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

type Dimension =
  | "seatHeight" | "wheelbase" | "width" | "wheelDiameter" | "frontWheelDiameter" | "mass";
type Colored = "body" | "tyres" | "seat" | "metal";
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

/** A motorcycle or scooter with two wheels, a seat and handlebar. */
export function declareMotorcyclePart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const seatHeight = size("seatHeight");
  const wheelbase = size("wheelbase");
  const width = size("width");
  const wheelDiameter = size("wheelDiameter");
  const frontWheelDiameter = size("frontWheelDiameter");
  const halfBase: E = half(wheelbase);
  const rearRadius: E = half(wheelDiameter);
  const frontRadius: E = half(frontWheelDiameter);
  const tyreWidth: E = scale(seatHeight, 0.48);
  const bodyY: E = scale(seatHeight, 0.56);
  const bodyHeight: E = scale(seatHeight, 0.52);
  const bodyDepth: E = scale(wheelbase, 0.52);
  const seatZ: E = scale(wheelbase, -0.08);
  const barY: E = scale(seatHeight, 1.05);
  const barZ: E = scale(halfBase, 0.72);
  const forkLength: E = minus(barY, frontRadius);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    bodyMount: port(place([0, bodyY, 0]), "support"),
    seatMount: port(place([0, seatHeight, seatZ]), "support"),
    handlebarMount: port(place([0, barY, barZ], [{ axis: "z", degrees: -90 }]), "support"),
    forkMount: port(place([0, plus(frontRadius, half(forkLength)), barZ]), "support"),
    rearWheelPivot: port(place([0, rearRadius, AutoMovieArchetypeMeasure.product([-1, halfBase])], [{ axis: "z", degrees: -90 }]), "support"),
    frontWheelPivot: port(place([0, frontRadius, halfBase], [{ axis: "z", degrees: -90 }]), "support"),
  };
  const sites: Record<string, Site> = {
    seat: AutoMovieArchetypeContact.seat({
      frame: place([0, seatHeight, seatZ]),
      width: scale(width, 0.55),
      depth: scale(wheelbase, 0.28),
    }),
    leftGrip: AutoMovieArchetypeContact.grip({
      frame: place([scale(width, -0.5), barY, barZ]),
      length: scale(width, 0.2),
      radius: scale(width, 0.04),
    }),
    rightGrip: AutoMovieArchetypeContact.grip({
      frame: place([scale(width, 0.5), barY, barZ]),
      length: scale(width, 0.2),
      radius: scale(width, 0.04),
    }),
    leftFootrest: AutoMovieArchetypeContact.pad({
      frame: place([scale(width, -0.38), scale(seatHeight, 0.4), 0]),
      width: scale(width, 0.16),
      depth: scale(width, 0.22),
    }),
    rightFootrest: AutoMovieArchetypeContact.pad({
      frame: place([scale(width, 0.38), scale(seatHeight, 0.4), 0]),
      width: scale(width, 0.16),
      depth: scale(width, 0.22),
    }),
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
  const boxLeaf = (w: E, h: E, d: E, color: string, kind: AutoMovieArchetypeMatter.Kind): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...matter(kind, color), shape: { type: "box", width: w, height: h, depth: d } },
      ports: { base: port(place([0, 0, 0])) },
    });
  attach("frame", "bodyMount", boxLeaf(scale(width, 0.34), bodyHeight, bodyDepth, colors.body, "aluminium"));
  attach("seat", "seatMount", boxLeaf(scale(width, 0.55), scale(seatHeight, 0.14), scale(wheelbase, 0.28), colors.seat, "leather"));
  attach("handlebar", "handlebarMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.metal), shape: { type: "cylinder", radius: scale(width, 0.03), height: width } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  attach("fork", "forkMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.metal), shape: { type: "cylinder", radius: scale(width, 0.035), height: forkLength } },
    ports: { base: port(place([0, 0, 0])) },
  }));
  const wheel = (name: string, pivot: string, spin: string, radiusE: E): void => {
    uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...matter("rubber", colors.tyres), shape: { type: "cylinder", radius: radiusE, height: tyreWidth } },
      ports: { base: port(place([0, 0, 0])) },
    }));
    joins[spin] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("body", pivot),
      AutoMovieArchetypePart.ref(name, "base"),
      "endless",
    );
    controls[spin] = { joint: spin };
    bands[spin + "Road"] = AutoMovieArchetypeBandRoll.of({
      at: AutoMovieArchetypePart.ref(name, "base"),
      axis: { joint: spin },
      coaxialGap: 0,
      coaxialAngle: 0,
      radius: radiusE,
      interval: [AutoMovieArchetypeMeasure.product([-1, half(tyreWidth)]), half(tyreWidth)],
      material: "rubber",
    });
  };
  wheel("rearWheel", "rearWheelPivot", "rearSpin", rearRadius);
  wheel("frontWheel", "frontWheelPivot", "frontSpin", frontRadius);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      seat: AutoMovieArchetypePart.ref("body", "seat"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
      leftFootrest: AutoMovieArchetypePart.ref("body", "leftFootrest"),
      rightFootrest: AutoMovieArchetypePart.ref("body", "rightFootrest"),
    },
    controls,
    bands,
    totalKg: size("mass"),
  });
}