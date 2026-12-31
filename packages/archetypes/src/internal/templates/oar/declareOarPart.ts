import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];

type Dimension =
  | "oarLength" | "oarInboard" | "loom" | "lockBar" | "lockShank" | "lockRise"
  | "gripLength" | "gripDiameter" | "bladeLength" | "bladeWidth" | "bladeThickness"
  | "oarSweep" | "oarLower" | "oarRaise";
type Colored = "oar" | "blade" | "oarlock";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly build?: { readonly lockClosed?: boolean };
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const plus = (a: E, b: E): E => AutoMovieArchetypeMeasure.sum([a, b]);

function place(
  xyz: readonly [E, E, E],
  turns: readonly { readonly axis: "x" | "y" | "z"; readonly degrees: number }[] = [],
): Frame {
  return { type: "turns", xyz, turns };
}
function port(frame: Frame, accepts: IAutoMoviePartPort["accepts"] = "both"): IAutoMoviePartPort {
  return { frame, accepts };
}
function matter(kind: AutoMovieArchetypeMatter.Kind, color: string): AutoMovieArchetypeMatter.Matter {
  return { ...AutoMovieArchetypeMatter.weighed(kind), color };
}

/** One oar in its horned lock with sweep, lift and feather hinges. */
export function declareOarPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const oarLength = size("oarLength");
  const oarInboard = size("oarInboard");
  const loom = size("loom");
  const lockBar = size("lockBar");
  const lockShank = size("lockShank");
  const lockRise = size("lockRise");
  const gripLength = size("gripLength");
  const gripDiameter = size("gripDiameter");
  const bladeLength = size("bladeLength");
  const bladeWidth = size("bladeWidth");
  const bladeThickness = size("bladeThickness");
  const outboard: E = AutoMovieArchetypeMeasure.difference(oarLength, oarInboard);
  const root: E = AutoMovieArchetypeMeasure.difference(outboard, bladeLength);
  const gripEnd: E = AutoMovieArchetypeMeasure.difference(gripLength, oarInboard);
  const gripCenter: E = AutoMovieArchetypeMeasure.difference(half(gripLength), oarInboard);
  const loomLength: E = AutoMovieArchetypeMeasure.difference(root, gripEnd);
  const loomCenter: E = plus(gripEnd, half(loomLength));
  const bladeCenter: E = plus(root, half(bladeLength));
  const around: E = plus(half(loom), lockBar);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartAssembly.IRef> = {};
  const sites: Record<string, IAutoMoviePartAssembly.IRef> = {};
  const drawing = (name: string): IAutoMoviePartLeaf["drawing"] | undefined => params.drawings?.[name];

  const bodyMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    sweepPivot: port(place([0, 0, 0]), "support"),
  };
  const bodyLeaf = AutoMovieArchetypePart.frame(bodyMounts);
  uses.body = AutoMovieArchetypePart.use(bodyLeaf);

  const featherSites: Record<string, Site> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: place([gripCenter, 0, 0]),
      length: gripLength,
      radius: half(gripDiameter),
    }),
    tip: AutoMovieArchetypeContact.pad({
      frame: place([outboard, 0, 0], [{ axis: "z", degrees: -90 }]),
      width: bladeThickness,
      depth: bladeWidth,
    }),
  };
  const featherMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    loomMount: port(place([loomCenter, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
    handleMount: port(place([gripCenter, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
    bladeMount: port(place([bladeCenter, 0, 0]), "support"),
    grip: port(place([gripCenter, 0, 0]), "both"),
    tip: port(place([outboard, 0, 0], [{ axis: "z", degrees: -90 }]), "both"),
  };
  const featherLeaf = AutoMovieArchetypePart.frame(featherMounts, featherSites);
  uses.feather = AutoMovieArchetypePart.use(featherLeaf);

  const dipMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    featherPivot: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
  };
  uses.dip = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(dipMounts));

  const sweepMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    dipPivot: port(place([0, 0, 0], [{ axis: "x", degrees: 90 }]), "support"),
  };
  uses.sweep = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(sweepMounts));

  const attach = (name: string, frame: Frame, leaf: IAutoMoviePartLeaf): void => {
    bodyMounts[`${name}Mount`] = port(frame, "support");
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", `${name}Mount`),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  attach(
    "shank",
    place([0, AutoMovieArchetypeMeasure.product([-1, half(lockRise)]), 0]),
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("steel", colors.oarlock),
        shape: { type: "cylinder", radius: half(lockShank), height: lockRise },
      },
      ports: { base: port(place([0, 0, 0])) },
    }),
  );
  attach(
    "aftHorn",
    place([0, 0, AutoMovieArchetypeMeasure.product([-1, around])]),
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("steel", colors.oarlock),
        shape: { type: "box", width: lockBar, height: lockBar, depth: lockBar },
      },
      ports: { base: port(place([0, 0, 0])) },
    }),
  );
  attach(
    "foreHorn",
    place([0, 0, around]),
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("steel", colors.oarlock),
        shape: { type: "box", width: lockBar, height: lockBar, depth: lockBar },
      },
      ports: { base: port(place([0, 0, 0])) },
    }),
  );
  if (params.build?.lockClosed === true) {
    const keeperDrawing = drawing("keeper");
    attach(
      "keeper",
      place([0, 0, 0]),
      AutoMovieArchetypePart.leaf({
        element: {
          ...matter("steel", colors.oarlock),
          shape: { type: "box", width: lockBar, height: lockBar, depth: around },
        },
        ports: { base: port(place([0, 0, 0])) },
        ...(keeperDrawing === undefined ? {} : { drawing: keeperDrawing }),
      }),
    );
  }

  const attachToFeather = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("feather", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const loomDrawing = drawing("loom");
  attachToFeather(
    "loom",
    "loomMount",
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("spruce", colors.oar),
        shape: { type: "cylinder", radius: half(loom), height: loomLength },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(loomDrawing === undefined ? {} : { drawing: loomDrawing }),
    }),
  );
  const handleDrawing = drawing("handle");
  attachToFeather(
    "handle",
    "handleMount",
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("spruce", colors.oar),
        shape: { type: "cylinder", radius: half(gripDiameter), height: gripLength },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(handleDrawing === undefined ? {} : { drawing: handleDrawing }),
    }),
  );
  const bladeDrawing = drawing("blade");
  attachToFeather(
    "blade",
    "bladeMount",
    AutoMovieArchetypePart.leaf({
      element: {
        ...matter("spruce", colors.blade),
        shape: { type: "box", width: bladeLength, height: bladeThickness, depth: bladeWidth },
      },
      ports: { base: port(place([0, 0, 0])) },
      ...(bladeDrawing === undefined ? {} : { drawing: bladeDrawing }),
    }),
  );

  joins.sweepJoint = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "sweepPivot"),
    AutoMovieArchetypePart.ref("sweep", "base"),
    [
      AutoMovieArchetypeMeasure.product([-1, size("oarSweep")]),
      size("oarSweep"),
    ],
  );
  controls.sweep = { joint: "sweepJoint" };
  joins.dipJoint = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("sweep", "dipPivot"),
    AutoMovieArchetypePart.ref("dip", "base"),
    [
      AutoMovieArchetypeMeasure.product([-1, size("oarLower")]),
      size("oarRaise"),
    ],
  );
  controls.dip = { joint: "dipJoint" };
  joins.featherJoint = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("dip", "featherPivot"),
    AutoMovieArchetypePart.ref("feather", "base"),
    [0, 90],
  );
  controls.feather = { joint: "featherJoint" };

  ports.base = AutoMovieArchetypePart.ref("body", "base");
  ports.grip = AutoMovieArchetypePart.ref("feather", "grip");
  ports.tip = AutoMovieArchetypePart.ref("feather", "tip");
  sites.grip = AutoMovieArchetypePart.ref("feather", "grip");
  sites.tip = AutoMovieArchetypePart.ref("feather", "tip");

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
  });
}