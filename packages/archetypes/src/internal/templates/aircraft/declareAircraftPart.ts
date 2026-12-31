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
import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";

type E = IAutoMovieModelDeclaration.IExpression<string>;
type Frame = IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;
type Join = IAutoMoviePartAssembly["joins"][string];
type BandMap = Record<string, AutoMovieArchetypeBandRoll.IInput>;

type Dimension = "length" | "span" | "height" | "wingArea" | "mass";
type Colored = "body" | "wings" | "glass" | "tyres" | "blades";
interface IData {
  readonly colors: Readonly<Record<Colored, string>>;
  readonly reference: Readonly<Record<Dimension, number>>;
}
interface IInput extends Readonly<Partial<Record<Dimension, E>>> {
  readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
}

const half = (value: E): E => AutoMovieArchetypeMeasure.product([0.5, value]);
const scale = (value: E, factor: number): E => AutoMovieArchetypeMeasure.product([factor, value]);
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

/** A light aircraft with wings, tail, propeller and tricycle gear. */
export function declareAircraftPart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const length = size("length");
  const span = size("span");
  const height = size("height");
  const fusWidth = scale(span, 0.09);
  const fusHeight = scale(height, 0.25);
  const fusDepth = scale(length, 0.7);
  const wingWidth = scale(span, 0.46);
  const wingDepth = AutoMovieArchetypeMeasure.ratio(size("wingArea"), span);
  const wheelRadius = scale(height, 0.09);
  const wheelWidth = scale(span, 0.014);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    fuselageMount: port(place([0, scale(height, 0.45), 0]), "support"),
    leftWingMount: port(place([scale(span, -0.25), scale(height, 0.5), scale(length, 0.04)], [{ axis: "z", degrees: 0 }]), "support"),
    rightWingMount: port(place([scale(span, 0.25), scale(height, 0.5), scale(length, 0.04)]), "support"),
    tailMount: port(place([0, scale(height, 0.48), scale(length, -0.4)]), "support"),
    finMount: port(place([0, scale(height, 0.78), scale(length, -0.4)]), "support"),
    glassMount: port(place([0, scale(height, 0.62), scale(length, 0.12)]), "support"),
    propellerPivot: port(place([0, scale(height, 0.45), scale(length, 0.38)]), "support"),
    leftWheelPivot: port(place([scale(span, -0.12), wheelRadius, scale(length, 0.12)], [{ axis: "z", degrees: -90 }]), "support"),
    rightWheelPivot: port(place([scale(span, 0.12), wheelRadius, scale(length, 0.12)], [{ axis: "z", degrees: -90 }]), "support"),
    noseWheelPivot: port(place([0, wheelRadius, scale(length, 0.42)], [{ axis: "z", degrees: -90 }]), "support"),
  };
  const sites: Record<string, Site> = {
    seat: AutoMovieArchetypeContact.seat({
      frame: place([0, scale(height, 0.42), scale(length, -0.02)]),
      width: fusWidth,
      depth: scale(fusDepth, 0.25),
    }),
    leftWing: AutoMovieArchetypeContact.top({
      frame: place([scale(span, -0.25), scale(height, 0.52), scale(length, 0.04)]),
      width: wingWidth,
      depth: scale(length, 0.14),
    }),
    rightWing: AutoMovieArchetypeContact.top({
      frame: place([scale(span, 0.25), scale(height, 0.52), scale(length, 0.04)]),
      width: wingWidth,
      depth: scale(length, 0.14),
    }),
    nose: AutoMovieArchetypeContact.point({ frame: place([0, scale(height, 0.45), scale(length, 0.36)]) }),
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(mounts, sites)),
  };
  const joins: Record<string, Join> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const bands: BandMap = {};
  const attach = (name: string, mount: string, leaf: IAutoMoviePartLeaf): void => {
    uses[name] = AutoMovieArchetypePart.use(leaf);
    joins[name] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", mount),
      AutoMovieArchetypePart.ref(name, "base"),
    );
  };
  const boxLeaf = (w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind, drawing?: IAutoMoviePartLeaf["drawing"]): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kind, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
      ...(drawing === undefined ? {} : { drawing }),
    });
  attach("fuselage", "fuselageMount", boxLeaf(fusWidth, fusHeight, fusDepth, colors.body, "aluminium", params.drawings?.["body-fuselage"]));
  attach("leftWing", "leftWingMount", boxLeaf(wingWidth, 0.12, wingDepth, colors.wings, "aluminium"));
  attach("rightWing", "rightWingMount", boxLeaf(wingWidth, 0.12, wingDepth, colors.wings, "aluminium"));
  attach("tailplane", "tailMount", boxLeaf(scale(span, 0.32), 0.08, scale(length, 0.14), colors.wings, "aluminium"));
  attach("fin", "finMount", boxLeaf(0.06, scale(height, 0.28), scale(length, 0.16), colors.wings, "aluminium"));
  attach("windshield", "glassMount", boxLeaf(scale(fusWidth, 0.8), scale(fusHeight, 0.5), 0.04, colors.glass, "glass"));
  const propellerRadius = scale(height, 0.14);
  uses.propeller = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.blades), shape: { type: "cylinder", radius: propellerRadius, height: 0.05 } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  joins.propeller = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "propellerPivot"),
    AutoMovieArchetypePart.ref("propeller", "base"),
    "endless",
  );
  controls.propeller = { joint: "propeller" };
  const wheel = (name: string, pivot: string, control: string): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...AutoMovieArchetypeMatter.shared("rubber"), color: colors.tyres, shape: { type: "cylinder", radius: wheelRadius, height: wheelWidth } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[control] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", pivot),
      AutoMovieArchetypePart.ref(name, "base"),
      "endless",
    );
    controls[control] = { joint: control };
    bands[control + "Road"] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "base"),
      axis: { joint: control },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: wheelRadius,
      interval: [AutoMovieArchetypeMeasure.product([-0.5, wheelWidth]), half(wheelWidth)],
      material: "rubber",
    });
  };
  wheel("leftWheel", "leftWheelPivot", "leftWheelSpin");
  wheel("rightWheel", "rightWheelPivot", "rightWheelSpin");
  wheel("noseWheel", "noseWheelPivot", "noseWheelSpin");
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      seat: AutoMovieArchetypePart.ref("body", "seat"),
      leftWing: AutoMovieArchetypePart.ref("body", "leftWing"),
      rightWing: AutoMovieArchetypePart.ref("body", "rightWing"),
      nose: AutoMovieArchetypePart.ref("body", "nose"),
    },
    controls,
    bands,
    totalKg: size("mass"),
  });
}