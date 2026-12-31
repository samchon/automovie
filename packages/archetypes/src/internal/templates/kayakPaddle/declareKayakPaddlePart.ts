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
  | "gripSpacing" | "gripLength" | "ferruleLength" | "featherTurn" | "mass";
type Colored = "shaft" | "blade" | "ferrule";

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

/** A straight kayak paddle with two blades and a feathering right half. */
export function declareKayakPaddlePart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const bladeLength = size("bladeLength");
  const bladeWidth = size("bladeWidth");
  const bladeThickness = size("bladeThickness");
  const shaftDiameter = size("shaftDiameter");
  const gripSpacing = size("gripSpacing");
  const gripLength = size("gripLength");
  const ferruleLength = size("ferruleLength");
  const featherTurn = size("featherTurn");
  const radius: E = half(shaftDiameter);
  const halfLength: E = half(length);
  const halfFerrule: E = half(ferruleLength);
  const bladeStart: E = minus(halfLength, bladeLength);
  const shaftLength: E = minus(bladeStart, halfFerrule);
  const shaftCenter: E = plus(halfFerrule, half(shaftLength));
  const bladeCenter: E = plus(bladeStart, half(bladeLength));

  const bodyMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    shaftMount: port(place([shaftCenter, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
    bladeMount: port(place([bladeCenter, 0, 0]), "support"),
    ferruleMount: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
    leftGripPort: port(place([half(gripSpacing), 0, 0]), "both"),
    leftTipPort: port(place([halfLength, 0, 0], [{ axis: "z", degrees: -90 }]), "both"),
    featherPivot: port(place([0, 0, 0], [{ axis: "z", degrees: -90 }]), "support"),
  };
  const bodySites: Record<string, Site> = {
    leftShaftGrip: AutoMovieArchetypeContact.grip({
      frame: place([shaftCenter, 0, 0]),
      length: shaftLength,
      radius,
    }),
    leftGrip: AutoMovieArchetypeContact.grip({
      frame: place([half(gripSpacing), 0, 0]),
      length: gripLength,
      radius,
    }),
    leftTip: AutoMovieArchetypeContact.pad({
      frame: place([halfLength, 0, 0], [{ axis: "z", degrees: -90 }]),
      width: bladeThickness,
      depth: bladeWidth,
    }),
  };

  const featherSites: Record<string, Site> = {
    rightShaftGrip: AutoMovieArchetypeContact.grip({
      frame: place([0, AutoMovieArchetypeMeasure.product([-1, shaftCenter]), 0], [{ axis: "z", degrees: 90 }]),
      length: shaftLength,
      radius,
    }),
    rightGrip: AutoMovieArchetypeContact.grip({
      frame: place([0, AutoMovieArchetypeMeasure.product([-1, half(gripSpacing)]), 0], [{ axis: "z", degrees: 90 }]),
      length: gripLength,
      radius,
    }),
    rightTip: AutoMovieArchetypeContact.pad({
      frame: place([0, AutoMovieArchetypeMeasure.product([-1, halfLength]), 0], [{ axis: "z", degrees: 180 }]),
      width: bladeThickness,
      depth: bladeWidth,
    }),
  };
  const featherMounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    shaftMount: port(place([0, AutoMovieArchetypeMeasure.product([-1, shaftCenter]), 0]), "support"),
    bladeMount: port(place([0, AutoMovieArchetypeMeasure.product([-1, bladeCenter]), 0]), "support"),
    rightGripPort: port(place([0, AutoMovieArchetypeMeasure.product([-1, half(gripSpacing)]), 0], [{ axis: "z", degrees: 90 }]), "both"),
    rightTipPort: port(place([0, AutoMovieArchetypeMeasure.product([-1, halfLength]), 0], [{ axis: "z", degrees: 180 }]), "both"),
  };

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyMounts, bodySites)),
    feather: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(featherMounts, featherSites)),
  };
  const joins: Record<string, Join> = {};
  const attach = (carrier: string, name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(carrier, mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const shaftDraw = params.drawings?.["body-shaft"];
  attach("body", "shaft", "shaftMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("composite", colors.shaft),
      shape: { type: "cylinder", radius, height: shaftLength },
    },
    ports: { base: port(place([0, 0, 0])) },
    ...(shaftDraw === undefined ? {} : { drawing: shaftDraw }),
  }));
  const bladeDraw = params.drawings?.["body-blade"];
  attach("body", "blade", "bladeMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("composite", colors.blade),
      shape: { type: "box", width: bladeLength, height: bladeThickness, depth: bladeWidth },
    },
    ports: { base: port(place([0, 0, 0])) },
    ...(bladeDraw === undefined ? {} : { drawing: bladeDraw }),
  }));
  const ferruleDraw = params.drawings?.["body-ferrule"];
  attach("body", "ferrule", "ferruleMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("aluminium", colors.ferrule),
      shape: { type: "cylinder", radius: half(shaftDiameter), height: ferruleLength },
    },
    ports: { base: port(place([0, 0, 0])) },
    ...(ferruleDraw === undefined ? {} : { drawing: ferruleDraw }),
  }));
  attach("feather", "rightShaft", "shaftMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("composite", colors.shaft),
      shape: { type: "cylinder", radius, height: shaftLength },
    },
    ports: { base: port(place([0, 0, 0])) },
  }));
  attach("feather", "rightBlade", "bladeMount", AutoMovieArchetypePart.leaf({
    element: {
      ...matter("composite", colors.blade),
      shape: { type: "box", width: bladeWidth, height: bladeLength, depth: bladeThickness },
    },
    ports: { base: port(place([0, 0, 0])) },
  }));

  joins.featherJoint = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "featherPivot"),
    AutoMovieArchetypePart.ref("feather", "base"),
    [
      AutoMovieArchetypeMeasure.product([-1, featherTurn]),
      featherTurn,
    ],
  );
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGripPort"),
      rightGrip: AutoMovieArchetypePart.ref("feather", "rightGripPort"),
      leftTip: AutoMovieArchetypePart.ref("body", "leftTipPort"),
      rightTip: AutoMovieArchetypePart.ref("feather", "rightTipPort"),
    },
    sites: {
      leftShaftGrip: AutoMovieArchetypePart.ref("body", "leftShaftGrip"),
      rightShaftGrip: AutoMovieArchetypePart.ref("feather", "rightShaftGrip"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("feather", "rightGrip"),
      leftTip: AutoMovieArchetypePart.ref("body", "leftTip"),
      rightTip: AutoMovieArchetypePart.ref("feather", "rightTip"),
    },
    controls: { feather: { joint: "featherJoint" } },
    totalKg: size("mass"),
  });
}