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
  | "length" | "bladeLength" | "bladeWidth" | "bladeThickness" | "shaftDiameter"
  | "gripSetback" | "gripLength" | "topGripLength" | "topGripDiameter" | "mass";
type Colored = "shaft" | "blade" | "grip";

interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const minus = (from: E, away: E): E => AutoMovieArchetypeMeasure.difference(from, away);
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
  return { ...AutoMovieArchetypeMatter.shared(kind), color };
}

/** A wooden canoe paddle along X with its blade toward -X. */
export function declareCanoePaddlePart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const bladeLength = size("bladeLength");
  const bladeWidth = size("bladeWidth");
  const bladeThickness = size("bladeThickness");
  const shaftDiameter = size("shaftDiameter");
  const gripLength = size("gripLength");
  const topGripLength = size("topGripLength");
  const topGripDiameter = size("topGripDiameter");
  const radius: E = half(shaftDiameter);
  const tip: E = AutoMovieArchetypeMeasure.product([-0.5, length]);
  const root: E = plus(tip, bladeLength);
  const crown: E = minus(half(length), half(topGripDiameter));
  const shaftLength: E = minus(crown, root);
  const shaftCenter: E = plus(root, half(shaftLength));
  const bladeCenter: E = plus(tip, half(bladeLength));

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    shaftMount: port(place([shaftCenter, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
    bladeMount: port(place([bladeCenter, 0, 0]), "support"),
    gripMount: port(place([crown, 0, 0], [{ axis: "x", degrees: 90 }]), "support"),
  };
  const sites: Record<string, Site> = {
    grip: AutoMovieArchetypeContact.grip({
      frame: place([crown, 0, 0], [{ axis: "y", degrees: 90 }]),
      length: topGripLength,
      radius: half(topGripDiameter),
    }),
    shaft: AutoMovieArchetypeContact.grip({
      frame: place([shaftCenter, 0, 0]),
      length: shaftLength,
      radius,
    }),
    shaftGrip: AutoMovieArchetypeContact.grip({
      frame: place([plus(root, size("gripSetback")), 0, 0]),
      length: gripLength,
      radius,
    }),
    tip: AutoMovieArchetypeContact.pad({
      frame: place([tip, 0, 0], [{ axis: "z", degrees: 90 }]),
      width: bladeThickness,
      depth: bladeWidth,
    }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const shaftDrawing = params.drawings?.["body-shaft"];
  attach("shaft", "shaftMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("birch", colors.shaft),
      shape: { type: "cylinder", radius, height: shaftLength },
    },
    ports: { base: port(place([0, 0, 0])) },
    ...(shaftDrawing === undefined ? {} : { drawing: shaftDrawing }),
  }));
  const bladeDrawing = params.drawings?.["body-blade"];
  attach("blade", "bladeMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("birch", colors.blade),
      shape: { type: "box", width: bladeLength, height: bladeThickness, depth: bladeWidth },
    },
    ports: { base: port(place([0, 0, 0])) },
    ...(bladeDrawing === undefined ? {} : { drawing: bladeDrawing }),
  }));
  const gripDrawing = params.drawings?.["body-grip"];
  attach("grip", "gripMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("birch", colors.grip),
      shape: { type: "cylinder", radius: half(topGripDiameter), height: topGripLength },
    },
    ports: { base: port(place([0, 0, 0])) },
    ...(gripDrawing === undefined ? {} : { drawing: gripDrawing }),
  }));
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      shaft: AutoMovieArchetypePart.ref("body", "shaft"),
      shaftGrip: AutoMovieArchetypePart.ref("body", "shaftGrip"),
      tip: AutoMovieArchetypePart.ref("body", "tip"),
    },
    totalKg: size("mass"),
  });
}