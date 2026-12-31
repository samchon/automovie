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
  | "wheelDiameter" | "bottomBracket" | "saddleHeight" | "handlebarWidth"
  | "chainstay" | "saddleWidth" | "mass";
type Colored = "frame" | "metal" | "tyres" | "saddle" | "handlebar";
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

/** A road bicycle with spoked-style wheels, a frame, saddle and handlebar. */
export function declareBicyclePart(params: IInput, data: IData): IAutoMoviePartAssembly {
  const colors: Readonly<Record<Colored, string>> = { ...data.colors, ...params.colors };
  const size = (name: Dimension): E => params[name] ?? data.reference[name];
  const wheelDiameter = size("wheelDiameter");
  const bottomBracket = size("bottomBracket");
  const saddleHeight = size("saddleHeight");
  const handlebarWidth = size("handlebarWidth");
  const chainstay = size("chainstay");
  const saddleWidth = size("saddleWidth");
  const radius: E = half(wheelDiameter);
  const tyreWidth: E = scale(chainstay, 0.08);
  const halfStay: E = half(chainstay);
  const frameTube: E = scale(chainstay, 0.08);
  const seatTubeLength: E = minus(saddleHeight, bottomBracket);
  const seatCenter: E = plus(bottomBracket, half(seatTubeLength));
  const barY: E = plus(saddleHeight, scale(chainstay, 0.12));
  const frontZ: E = halfStay;
  const rearZ: E = AutoMovieArchetypeMeasure.product([-1, halfStay]);

  const mounts: Record<string, IAutoMoviePartPort> = {
    base: port(place([0, 0, 0]), "both"),
    seatTubeMount: port(place([0, seatCenter, 0]), "support"),
    topTubeMount: port(place([0, plus(bottomBracket, scale(seatTubeLength, 0.72)), 0], [{ axis: "x", degrees: 90 }]), "support"),
    downTubeMount: port(place([0, plus(bottomBracket, scale(seatTubeLength, 0.3)), scale(halfStay, 0.9)]), "support"),
    saddleMount: port(place([0, saddleHeight, scale(chainstay, -0.12)]), "support"),
    handlebarMount: port(place([0, barY, scale(halfStay, 0.7)], [{ axis: "z", degrees: -90 }]), "support"),
    saddlePostMount: port(place([0, plus(bottomBracket, scale(seatTubeLength, 0.85)), 0]), "support"),
    frontWheelPivot: port(place([0, radius, frontZ], [{ axis: "z", degrees: -90 }]), "support"),
    rearWheelPivot: port(place([0, radius, rearZ], [{ axis: "z", degrees: -90 }]), "support"),
  };
  const sites: Record<string, Site> = {
    seat: AutoMovieArchetypeContact.seat({
      frame: place([0, saddleHeight, scale(chainstay, -0.12)]),
      width: saddleWidth,
      depth: scale(chainstay, 0.7),
    }),
    leftGrip: AutoMovieArchetypeContact.grip({
      frame: place([scale(handlebarWidth, -0.5), barY, scale(halfStay, 0.7)]),
      length: scale(handlebarWidth, 0.2),
      radius: scale(frameTube, 0.45),
    }),
    rightGrip: AutoMovieArchetypeContact.grip({
      frame: place([scale(handlebarWidth, 0.5), barY, scale(halfStay, 0.7)]),
      length: scale(handlebarWidth, 0.2),
      radius: scale(frameTube, 0.45),
    }),
    leftPedal: AutoMovieArchetypeContact.pad({
      frame: place([scale(chainstay, -0.16), bottomBracket, 0]),
      width: scale(chainstay, 0.2),
      depth: scale(chainstay, 0.16),
    }),
    rightPedal: AutoMovieArchetypeContact.pad({
      frame: place([scale(chainstay, 0.16), bottomBracket, 0]),
      width: scale(chainstay, 0.2),
      depth: scale(chainstay, 0.16),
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
  attach("seatTube", "seatTubeMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.frame), shape: { type: "cylinder", radius: half(frameTube), height: seatTubeLength } },
    ports: { base: port(place([0, 0, 0])) },
    ...(params.drawings?.["body-seatTube"] === undefined ? {} : { drawing: params.drawings["body-seatTube"] }),
  }));
  attach("topTube", "topTubeMount", boxLeaf(frameTube, frameTube, scale(chainstay, 0.75), colors.frame, "aluminium"));
  attach("saddle", "saddleMount", boxLeaf(saddleWidth, scale(frameTube, 0.9), scale(chainstay, 0.7), colors.saddle, "leather"));
  attach("handlebar", "handlebarMount", AutoMovieArchetypePart.leaf({
    element: { ...matter("aluminium", colors.handlebar), shape: { type: "cylinder", radius: half(frameTube), height: handlebarWidth } },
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
  wheel("frontWheel", "frontWheelPivot", "frontSpin", radius);
  wheel("rearWheel", "rearWheelPivot", "rearSpin", radius);
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("body", "base") },
    sites: {
      seat: AutoMovieArchetypePart.ref("body", "seat"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
      leftPedal: AutoMovieArchetypePart.ref("body", "leftPedal"),
      rightPedal: AutoMovieArchetypePart.ref("body", "rightPedal"),
    },
    controls,
    bands,
    totalKg: size("mass"),
  });
}