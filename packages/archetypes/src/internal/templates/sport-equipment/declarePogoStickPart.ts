import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

const EASED_RING = AutoMovieArchetypeFinish.ring({
  section: [
    [0.7, 0], [1, 0, 0.3], [1, 1, -0.3], [0.7, 1],
    [0.2, 1], [0, 1, -0.2], [0, 0, 0.2], [0.2, 0],
  ],
});
const BAR_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [[0.8, 0], [1, 0, 0.2], [1, 1, -0.2], [0.8, 1]],
});
const TWO_GRIPS = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.7, 0], [0.94, 0, 0.08], [1, 0, 0.3],
    [1, 0.04], [0.94, 0.06], [0.94, 0.08], [1, 0.1],
    [1, 0.16], [0.94, 0.18], [0.94, 0.2], [1, 0.22],
    [1, 0.25], [0.8, 0.255], [0.8, 0.745], [1, 0.75],
    [1, 0.78], [0.94, 0.8], [0.94, 0.82], [1, 0.84],
    [1, 0.9], [0.94, 0.92], [0.94, 0.94], [1, 0.96],
    [1, 1, -0.3], [0.94, 1, -0.08], [0.7, 1],
  ],
});
const FOOT_DRAWING = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.86, 0], [0.96, 0.08], [1, 0.2], [0.93, 0.24], [0.93, 0.32],
    [1, 0.36], [1, 0.5], [0.93, 0.54], [0.93, 0.62], [0.98, 0.66],
    [0.86, 0.9], [0.72, 1],
  ],
});
const SHEET_Y = AutoMovieArchetypeFinish.edged({
  along: "y", unit: "y", corner: 1,
  stations: [[0, 0.15], [0.15, 0], [0.85, 0], [1, 0.15]],
});

/** Declare a pogo stick with hollow barrel, stem, pedals, crossbar and sliding plunger. */
export function declarePogoStickPart(input: {
  readonly leg?: M;
  readonly compression?: M;
  readonly stemLength?: M;
  readonly barrelDiameter?: M;
  readonly boreDiameter?: M;
  readonly shaftDiameter?: M;
  readonly footHeight?: M;
  readonly footDiameter?: M;
  readonly handleWidth?: M;
  readonly handleDiameter?: M;
  readonly gripLength?: M;
  readonly pedalLength?: M;
  readonly pedalDepth?: M;
  readonly pedalThickness?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"barrel" | "grips" | "shaft" | "foot", string>>>;
} = {}): IAutoMoviePartAssembly {
  const leg = input.leg ?? 0.45;
  const compression = input.compression ?? 0.12;
  const stemLength = input.stemLength ?? 0.7;
  const barrelDiameter = input.barrelDiameter ?? 0.05;
  const shaftDiameter = input.shaftDiameter ?? 0.03;
  const boreDiameter = input.boreDiameter ?? AutoMovieArchetypeMeasure.product([1.1, shaftDiameter]);
  const footHeight = input.footHeight ?? 0.04;
  const footDiameter = input.footDiameter ?? 0.055;
  const handleWidth = input.handleWidth ?? 0.42;
  const handleDiameter = input.handleDiameter ?? 0.032;
  const gripLength = input.gripLength ?? AutoMovieArchetypeMeasure.product([0.275, handleWidth]);
  const pedalLength = input.pedalLength ?? 0.13;
  const pedalDepth = input.pedalDepth ?? 0.08;
  const pedalThickness = input.pedalThickness ?? 0.02;
  const massKg = input.massKg ?? 3.5;
  const colors = { barrel: "#8a8d91", grips: "#2c2f33", shaft: "#adb8c0", foot: "#4a4d52", ...input.colors };

  const barrelR = AutoMovieArchetypeMeasure.product([0.5, barrelDiameter]);
  const boreR = AutoMovieArchetypeMeasure.product([0.5, boreDiameter]);
  const shaftR = AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]);
  const footR = AutoMovieArchetypeMeasure.product([0.5, footDiameter]);
  const handleR = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const reach = AutoMovieArchetypeMeasure.difference(leg, footHeight);
  const barrelLen = AutoMovieArchetypeMeasure.difference(reach, compression);
  const bottom = AutoMovieArchetypeMeasure.product([-1, barrelLen]);
  const ground = AutoMovieArchetypeMeasure.product([-1, leg]);
  const shaftBottom = AutoMovieArchetypeMeasure.product([-1, reach]);
  const shaftTop = AutoMovieArchetypeMeasure.product([-1, compression]);
  const pedalX = AutoMovieArchetypeMeasure.sum([barrelR, AutoMovieArchetypeMeasure.product([0.5, pedalLength])]);
  const pedalMidY = AutoMovieArchetypeMeasure.sum([bottom, AutoMovieArchetypeMeasure.product([0.5, pedalThickness])]);
  const pedalTopY = AutoMovieArchetypeMeasure.sum([bottom, pedalThickness]);
  const gripX = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(handleWidth, gripLength)]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const mkLeaf = (
    shape: Bind<IAutoMoviePartLeaf.Shape>,
    material: string,
    color: string,
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf => AutoMovieArchetypePart.leaf({
    element: { shape, material, color, weight: { type: "allocated" } },
    ports: { base: { frame: identity, accepts: "both" } },
    ...(drawing === undefined ? {} : { drawing }),
  });

  const leftGrip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([gripX, stemLength, 0], [0, 0, -1], [1, 0, 0]),
    length: gripLength, radius: handleR,
  });
  const rightGrip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, gripX]), stemLength, 0], [0, 0, -1], [1, 0, 0]),
    length: gripLength, radius: handleR,
  });
  const leftPedal = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([pedalX, pedalTopY, 0], []),
    width: pedalLength, depth: pedalDepth,
  });
  const rightPedal = AutoMovieArchetypeContact.face({
    frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, pedalX]), pedalTopY, 0], []),
    width: pedalLength, depth: pedalDepth,
  });
  const footSite = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.turns([0, ground, 0], [{ axis: "x", degrees: 180 }]),
    radius: footR,
  });

  const slideFrame = AutoMovieArchetypeLocalFrame.facing([0, ground, 0], [0, 1, 0], [0, 0, 1]);
  const frame = AutoMovieArchetypePart.frame(
    {
      base: { frame: identity, accepts: "both" },
      barrelMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, bottom, 0], []), accepts: "support" },
      stemMount: { frame: identity, accepts: "support" },
      handleMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, stemLength, 0], [{ axis: "z", degrees: -90 }]), accepts: "support" },
      leftPedalMount: { frame: AutoMovieArchetypeLocalFrame.turns([pedalX, pedalMidY, 0], []), accepts: "support" },
      rightPedalMount: { frame: AutoMovieArchetypeLocalFrame.turns([AutoMovieArchetypeMeasure.product([-1, pedalX]), pedalMidY, 0], []), accepts: "support" },
      tipSlide: { frame: slideFrame, accepts: "support" },
    },
    { leftGrip, rightGrip, leftPedal, rightPedal },
  );

  const plungerFrame = AutoMovieArchetypePart.frame(
    {
      base: { frame: slideFrame, accepts: "base" },
      shaftMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, shaftBottom, 0], []), accepts: "support" },
      footMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, ground, 0], []), accepts: "support" },
    },
    { foot: footSite },
  );
  const plunger = AutoMovieArchetypePart.assemble({
    base: "plungerFrame",
    uses: {
      plungerFrame: AutoMovieArchetypePart.use(plungerFrame),
      shaft: AutoMovieArchetypePart.use(mkLeaf(
        { type: "tube", stations: [{ y: 0, outer: shaftR }, { y: AutoMovieArchetypeMeasure.difference(shaftTop, shaftBottom), outer: shaftR }] },
        "steel", colors.shaft, BAR_DRAWING,
      )),
      foot: AutoMovieArchetypePart.use(mkLeaf(
        { type: "tube", stations: [{ y: 0, outer: footR }, { y: footHeight, outer: footR }] },
        "rubber", colors.foot, FOOT_DRAWING,
      )),
    },
    joins: {
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plungerFrame", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      foot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("plungerFrame", "footMount"), AutoMovieArchetypePart.ref("foot", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("plungerFrame", "base") },
    sites: { foot: AutoMovieArchetypePart.ref("plungerFrame", "foot") },
  });

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      barrel: AutoMovieArchetypePart.use(mkLeaf(
        { type: "tube", stations: [{ y: 0, outer: barrelR, inner: boreR }, { y: barrelLen, outer: barrelR, inner: boreR }] },
        "steel", colors.barrel, EASED_RING,
      )),
      stem: AutoMovieArchetypePart.use(mkLeaf(
        { type: "tube", stations: [{ y: 0, outer: barrelR }, { y: stemLength, outer: barrelR }] },
        "steel", colors.barrel, BAR_DRAWING,
      )),
      handle: AutoMovieArchetypePart.use(mkLeaf(
        { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, handleWidth]), outer: handleR }, { y: AutoMovieArchetypeMeasure.product([0.5, handleWidth]), outer: handleR }] },
        "rubber", colors.grips, TWO_GRIPS,
      )),
      leftPedal: AutoMovieArchetypePart.use(mkLeaf(
        { type: "box", width: pedalLength, height: pedalThickness, depth: pedalDepth },
        "rubber", colors.grips, SHEET_Y,
      )),
      rightPedal: AutoMovieArchetypePart.use(mkLeaf(
        { type: "box", width: pedalLength, height: pedalThickness, depth: pedalDepth },
        "rubber", colors.grips, SHEET_Y,
      )),
      plunger: AutoMovieArchetypePart.use(plunger),
    },
    joins: {
      barrel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "barrelMount"), AutoMovieArchetypePart.ref("barrel", "base")),
      stem: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "stemMount"), AutoMovieArchetypePart.ref("stem", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      leftPedal: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "leftPedalMount"), AutoMovieArchetypePart.ref("leftPedal", "base")),
      rightPedal: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rightPedalMount"), AutoMovieArchetypePart.ref("rightPedal", "base")),
      tip: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("frame", "tipSlide"), AutoMovieArchetypePart.ref("plunger", "base"), [0, compression]),
    },
    controls: { tip: { joint: "tip" } },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites: {
      leftGrip: AutoMovieArchetypePart.ref("frame", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("frame", "rightGrip"),
      leftPedal: AutoMovieArchetypePart.ref("frame", "leftPedal"),
      rightPedal: AutoMovieArchetypePart.ref("frame", "rightPedal"),
      foot: AutoMovieArchetypePart.ref("plunger", "foot"),
    },
    totalKg: massKg,
  });
}
