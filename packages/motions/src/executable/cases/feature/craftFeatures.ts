import {
  AutoMovieArchetypeClayWorkpiece, AutoMovieArchetypeCraftTool, AutoMovieArchetypeEasel, AutoMovieArchetypeHandSaw, AutoMovieArchetypePalette,
  AutoMovieArchetypePotteryWheel, AutoMovieArchetypeWoodStock, AutoMovieArchetypeWoodworkingTool, AutoMovieArchetypeSculptingStand, AutoMovieArchetypeSeat,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanCraft as Craft } from "../../../templates/performance/play/AutoMovieMotionHumanCraft";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, owns, point, region, siteAt, still, TOP, UP, workCase, X } from "./workCase";

type Prop = IAutoMovieMotionPerformance.IProp;

const { at, fixture, inHand, loose, siteOf } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/craftFeatures.ts", line: 1, column: 1,
};

/** Hands and tools at a craft go where the work needs them. None has been played yet. */
export function craftFeatures(): readonly IMotionFeatureCase[] {
  return [paint(), throwOnWheel(), smear(), carve(), sawPlank(), sandPlank(), measurePlank()];
}

/** The canvas is an arm's length and a brush ahead of the painter, its middle at the height of the breast. */
function studio(): readonly Prop[] {
  return [
    fixture("easel", AutoMovieArchetypeEasel.create({ location: LOCATION, width: 0.5, height: 0.6, centre: 1.25, mass: 4 }), at(0, 0, 0.62)),
    inHand("brush", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "brush", kind: "paintbrush" }), "right", "grip"),
    inHand("palette", AutoMovieArchetypePalette.create({ location: LOCATION, id: "palette", kind: "palette" }), "left", "hold"),
  ];
}

/** A row of dabs, a sweep across and a fine line with the little finger on the canvas, then two feet back. */
const PAINTING = {
  easel: "easel", brush: "brush", hand: "right", clear: 0.06,
  attitude: { forward: { x: 0.3, y: -1, z: 0.4 }, up: { x: 0, y: 0.3, z: 1 } },
  palette: {
    prop: "palette", at: { out: 0.6, up: -0.9, ahead: 1, y: { x: 0, y: 1, z: 0 }, z: { x: 0.5, y: 0, z: 1 } },
    dip: { x: 0, z: 0.03, radius: 0.012, turns: 2, seconds: 0.8, attitude: { forward: { x: 0.4, y: -1, z: 0.3 }, up: { x: 0, y: 0.3, z: 1 } } },
    before: "each",
  },
  strokes: [
    { style: { type: "dab", taps: 3, lift: 0.02 }, from: { x: -0.05, up: 0.02 }, to: { x: 0.03, up: 0.05 }, seconds: 1.2 },
    { style: { type: "sweep" }, from: { x: 0.08, up: -0.04 }, to: { x: -0.12, up: 0 }, seconds: 0.9 },
    { style: { type: "detail", brace: { x: -0.07, up: -0.08 } }, from: { x: -0.03, up: -0.02 }, to: { x: -0.02, up: 0 }, seconds: 1 },
  ],
  appraise: { first: "right", back: 0.25, lift: 0.04, tilt: 8, pace: { step: 0.45, look: 1.2 } },
  pace: { dip: 0.7, approach: 0.7, clear: 0.25, withdraw: 0.6 },
} as const satisfies Craft.IPaint;

function paint(): IMotionFeatureCase {
  const { strokes, clear, palette, appraise } = PAINTING;
  const count: number = strokes.length;
  const names: readonly string[] = Array.from({ length: count }, (_, i) => i + 1)
    .flatMap((i) => [`dip${i}`, `stroke${i}`, `stroke${i}Clear`]);
  const [{ style: dab }] = strokes;
  // The share of the dabs that is over at each tap and between two of them.
  const dabbed = (shares: readonly number[]): IMotionFeatureCase.IAt => ({
    type: "at", instants: shares.map((share) => ({ type: "share", from: actingEvent("stroke1"), to: actingEvent("stroke1Left"), share })),
  });
  const taps: readonly number[] = Array.from({ length: dab.taps }, (_, k) => (k + 0.5) / dab.taps);
  const between: readonly number[] = Array.from({ length: dab.taps - 1 }, (_, k) => (k + 1) / dab.taps);
  const inPaint: number = Math.hypot(palette.dip.x, palette.dip.z) + palette.dip.radius;
  return workCase({
    name: "craft-paint-at-easel", props: studio(), play: Craft.paintAtEasel(PAINTING),
    promises: [
      actingOrder(...names, "backing", "appraising", "returning"),
      // The bristles are in the paint on the face while they go round in it.
      ...strokes.map((_, i): IMotionFeaturePromise => ({
        type: "apart", a: siteAt("brush", "tip"), b: siteAt("palette", "face"), during: actingDuring(`dip${i + 1}`, `dip${i + 1}Left`), maximum: inPaint + 0.002,
      })),
      // The sweep and the fine line stay in the plane of the canvas, and every stroke ends off it.
      ...[2, 3].map((i): IMotionFeaturePromise => ({
        type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD,
        during: actingDuring(`stroke${i}`, `stroke${i}Left`), minimum: -0.002, maximum: 0.002,
      })),
      { type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD, during: actingDuring("stroke1", "stroke1Left"), maximum: 0.002 },
      // Each dab puts the bristles on the canvas once a tap and takes them off before the next one.
      { type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD, during: dabbed(taps), minimum: -0.002, maximum: 0.002 },
      { type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD, during: dabbed(between), maximum: 0.002 - dab.lift },
      ...strokes.map((_, i): IMotionFeaturePromise => ({
        type: "past", point: siteAt("brush", "tip"), of: siteAt("easel", "canvas"), along: AHEAD, during: actingAt(`stroke${i + 1}Clear`), maximum: 0.002 - clear,
      })),
      goesTo("brush", "tip", "stroke2", "stroke2Left", { ...X, x: -1 }, 0.195),
      owns("brush", actingDuring("start", "end")), owns("palette", actingDuring("start", "end")),
      still("easel", "canvas", "start", "end"),
      ...(["soleLeft", "soleRight"] as const).map((sole): IMotionFeaturePromise => ({
        type: "travel", point: region(sole), from: actingEvent("start"), to: actingEvent("appraising"), along: AHEAD,
        minimum: -appraise.back - 0.01, maximum: 0.01 - appraise.back,
      })),
      ...(["soleLeft", "soleRight"] as const).map((sole): IMotionFeaturePromise => ({
        type: "travel", point: region(sole), from: actingEvent("start"), to: actingEvent("end"), maximum: 0.01,
      })),
    ],
  });
}

/** The wheel stands before the potter's knees, its clay 6 cm round. */
const WHEEL = at(0, 0, 0.56);

/** The palms on both sides centre the clay; then the left fingers inside and the right ones outside draw its wall up. */
const THROWING = {
  mode: "wheelThrow", wheel: "wheel", rim: siteOf("wheel", "outside"), brace: true,
  passes: [
    {
      stage: "center", seconds: 1.6, turns: 6,
      hands: {
        left: { from: { surface: "palm", x: 0.06, z: 0, up: -0.04, out: X, fingers: { x: 0, y: -0.2, z: 1 } } },
        right: { from: { surface: "palm", x: -0.06, z: 0, up: -0.04, out: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: -0.2, z: 1 } } },
      },
    },
    {
      stage: "pullWall", seconds: 2.4, turns: 5, raise: 0.07,
      hands: {
        left: { from: { surface: "middlePad", x: -0.052, z: 0, up: -0.015, out: X, fingers: { x: 0, y: -1, z: 0.3 } } },
        right: { from: { surface: "middlePad", x: -0.06, z: 0, up: -0.015, out: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: -0.4, z: 1 } } },
      },
    },
  ],
  body: { lean: 22, gaze: { target: siteOf("wheel", "outside"), recruit: "head" } },
  between: { approach: { seconds: 1, turns: 2 }, change: { seconds: 0.8, turns: 3 }, withdraw: { seconds: 0.8, turns: 2 } },
} as const satisfies Craft.IWheelThrow;

const { cylinder } = AutoMovieArchetypeClayWorkpiece.REFERENCE;
const STAND = AutoMovieArchetypeSculptingStand.REFERENCE;

/** The stand ahead of the sculptor, the edge that is taken at their left. */
function stand(): readonly Prop[] {
  return [
    fixture("stand", AutoMovieArchetypeSculptingStand.create({ location: LOCATION, id: "stand", ...STAND }), at(0, 0, 0.45, 90)),
    {
      ...loose("clay", AutoMovieArchetypeClayWorkpiece.create({ location: LOCATION, id: "clay", kind: "cylinder", ...cylinder }), at(0, 0, 0)),
      mounted: { prop: "stand", point: "top", offset: at(0, 0, 0) },
    },
  ];
}

/** Half the length of a mark across the near face of the clay, and how far its curve stands out in the middle. */
const HALF = 0.02;
const RADIUS = cylinder.bellyDiameter / 2;
const CHORD = Math.sqrt(RADIUS ** 2 - HALF ** 2);

/** A mark across the near face of the clay at a height over the disc. */
const mark = (up: number, forward: IAutoMovieVector3, upper: IAutoMovieVector3) => ({
  on: facing(0, STAND.height + up, 0.45 - CHORD, { x: 0, y: 0, z: -1 }, UP), from: { x: -HALF, z: 0 }, to: { x: HALF, z: 0 }, bulge: RADIUS - CHORD,
  attitude: { forward, up: upper }, seconds: 0.9,
});

/** The thumb smears the clay twice, with a turn of the stand in between. */
const SMEARING = {
  mode: "tabletopSculpt", stand: "stand", hand: "right", with: { type: "digit", surface: "thumbPad" }, clear: 0.04,
  marks: [
    { ...mark(0.09, { x: 0.6, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }), turn: 35 },
    mark(0.075, { x: 0.6, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }),
  ],
  body: { gaze: { target: siteOf("clay", "rimTop"), recruit: "head" } },
  pace: { approach: 0.7, clear: 0.2, withdraw: 0.6 },
} as const satisfies Craft.ITabletopSculpt;

/** The loop of a tool takes clay off in the same place. */
const CARVING = {
  ...SMEARING, with: { type: "tool", prop: "loop" },
  marks: [mark(0.09, { x: 0.4, y: -1, z: 0.2 }, { x: 0, y: 0.2, z: 1 })],
} as const satisfies Craft.ITabletopSculpt;
/** The potter's own thighs brace the elbows, and the wall comes up between the fingers. */
function throwOnWheel(): IMotionFeatureCase {
  const palms = actingDuring("center1", "center1Done");
  return workCase({
    name: "craft-throw-on-wheel", play: Craft.sculptClay(THROWING),
    props: [
      fixture("chair", AutoMovieArchetypeSeat.create({ location: LOCATION, id: "chair", kind: "dining", mass: 5 }, 1), at(0, 0, 0)),
      fixture("wheel", AutoMovieArchetypePotteryWheel.create({ location: LOCATION, id: "wheel" }), WHEEL),
    ],
    before: [Everyday.sit({ descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" } })],
    promises: [
      actingOrder("center1", "center1Done", "pullWall2", "pullWall2Done"),
      // The palms stand on opposite sides of the axis, one radius of the clay away.
      ...([["palmLeft", X], ["palmRight", { ...X, x: -1 }]] as const).map(([palm, along]): IMotionFeaturePromise => ({
        type: "past", point: region(palm), of: siteAt("wheel", "outside"), along, during: palms, minimum: 0.058, maximum: 0.065,
      })),
      ...(["Left", "Right"] as const).map((side): IMotionFeaturePromise => ({
        type: "meet", a: region(`elbow${side}`), b: region(`thighInner${side}`), during: actingDuring("center1", "pullWall2Done"),
      })),
      goesTo("wheel", "outside", "pullWall2", "pullWall2Done", UP, 0.069),
      still("wheel", "outside", "start", "center1Done"),
      ...(["middlePadLeft", "middlePadRight"] as const).map((pad): IMotionFeaturePromise => ({
        type: "travel", point: region(pad), from: actingEvent("pullWall2"), to: actingEvent("pullWall2Done"), measure: "height", minimum: 0.065, maximum: 0.075,
      })),
    ],
  });
}

function smear(): IMotionFeatureCase {
  const end = (x: number, up: number): IMotionFeaturePoint => point(x, STAND.height + up, 0.45 - CHORD);
  return workCase({
    name: "craft-smear-clay-by-thumb", props: stand(), play: Craft.sculptClay(SMEARING),
    promises: [
      actingOrder("mark1", "mark1Left", "mark1Clear", "mark2", "mark2Left", "mark2Clear"),
      { type: "meet", a: region("thumbPadRight"), b: end(-HALF, 0.09), during: actingAt("mark1") },
      { type: "meet", a: region("thumbPadRight"), b: end(HALF, 0.09), during: actingAt("mark1Left") },
      { type: "meet", a: region("thumbPadRight"), b: end(-HALF, 0.075), during: actingAt("mark2") },
      { type: "meet", a: region("thumbPadRight"), b: end(HALF, 0.075), during: actingAt("mark2Left") },
      gripsOn("left", "stand", "rim", "mark1", "mark2Clear"),
      // The disc turns between the marks and stands while the thumb is on the clay.
      goesTo("stand", "rim", "mark1Clear", "mark2", { x: 0, y: 0, z: -1 }, 0.095),
      still("stand", "rim", "mark1", "mark1Left"), still("stand", "rim", "mark2", "mark2Left"),
    ],
  });
}

function carve(): IMotionFeatureCase {
  const end = (x: number): IMotionFeaturePoint => point(x, STAND.height + 0.09, 0.45 - CHORD);
  return workCase({
    name: "craft-carve-clay-with-loop",
    props: [...stand(), inHand("loop", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "loop", kind: "loopTool" }), "right", "grip")],
    play: Craft.sculptClay(CARVING),
    promises: [
      actingOrder("mark1", "mark1Left", "mark1Clear"), owns("loop", actingDuring("start", "end")),
      { type: "meet", a: siteAt("loop", "tip"), b: end(-HALF), during: actingAt("mark1") },
      { type: "meet", a: siteAt("loop", "tip"), b: end(HALF), during: actingAt("mark1Left") },
      gripsOn("left", "stand", "rim", "mark1", "mark1Clear"), still("stand", "rim", "start", "end"),
    ],
  });
}

/** The palm holds the plank 25 cm from the line of the cut. */
const PLANK = { ...AutoMovieArchetypeWoodStock.REFERENCE.board, hold: 0.6 } as const;
const HORSE = AutoMovieArchetypeWoodStock.REFERENCE.sawhorse;
const TAPE = AutoMovieArchetypeWoodworkingTool.REFERENCE.measuringTape;

/** Two sawhorses under a plank whose end to be cut off is at the carpenter's right. */
function sawhorses(): readonly Prop[] {
  const horse = (id: string, x: number): Prop =>
    fixture(id, AutoMovieArchetypeWoodStock.create({ location: LOCATION, id, kind: "sawhorse", ...HORSE }), at(x, 0, 0.62, 90));
  return [
    horse("near", 0.02), horse("far", 0.52),
    fixture("plank", AutoMovieArchetypeWoodStock.create({ location: LOCATION, id: "plank", kind: "board", ...PLANK }), at(0.07, HORSE.height, 0.5, 180)),
    inHand("saw", AutoMovieArchetypeHandSaw.create({ location: LOCATION, id: "saw", length: 0.55, blade: 0.42, bladeWidth: 0.1, gripDiameter: 0.028, mass: 0.45 }), "right", "grip"),
  ];
}

/** Six strokes at 45 degrees, the right foot back. */
const SAWING = {
  mode: "saw", saw: "saw", hand: "right", angle: 45, stroke: { back: -0.13, out: 0.13 }, depth: 0.012, strokes: 6,
  // The plank is turned about, and the cut goes away from the carpenter.
  cut: { type: "offset", of: siteOf("plank", "cutLine"), transform: at(0, 0, 0, 180) }, steady: siteOf("plank", "hold"),
  stance: { foot: "right", back: 0.3, lift: 0.04 }, body: { lean: 30, gaze: { target: siteOf("plank", "cutLine"), recruit: "head" } },
  pace: { approach: 1, saw: 5.4, withdraw: 0.9 },
} as const satisfies Craft.ISaw;

/** The plank on the bench, moved along it by so many metres. */
function planked(x: number): readonly Prop[] {
  return [
    BENCH,
    fixture("plank", AutoMovieArchetypeWoodStock.create({ location: LOCATION, id: "plank", kind: "board", ...PLANK }), at(x, TOP, 0.5)),
  ];
}

/** Ten quick strokes along the grain, and the dust swept away with the left palm. */
const SANDING = {
  mode: "sand", block: "block", hand: "right", on: siteOf("plank", "hold"), from: { x: 0, z: -0.02 }, to: { x: 0, z: 0.2 }, strokes: 10,
  steady: facing(0.33, TOP + PLANK.thickness, 0.5, UP, AHEAD),
  sweep: { from: facing(0.02, TOP + PLANK.thickness, 0.5, UP, AHEAD), to: facing(0.36, TOP + PLANK.thickness, 0.5, UP, AHEAD) },
  body: { lean: 15, gaze: { target: siteOf("plank", "hold"), recruit: "head" } },
  pace: { approach: 0.8, sand: 4, turn: 0.7, sweep: 0.8, withdraw: 0.7 },
} as const satisfies Craft.ISand;

/** The end of the plank stands 30 cm to the left, and the case goes 40 cm to the right of it. */
const END = 0.3;
const CATCH = 0.002;
const MEASURING = {
  mode: "measure", tape: "tape", hand: "right", length: 0.4,
  // The hook hangs 2 mm over the edge. Its case stands as low as the hook, so more would sink the case into the wood.
  end: { type: "proportional", of: siteOf("plank", "measureEnd"), z: { metres: PLANK.thickness / 2 - CATCH } },
  hook: { at: facing(END + 4 * TAPE.bladeThickness, TOP + PLANK.thickness + 0.006, 0.5, X, AHEAD), surface: "indexPad" },
  body: { lean: 20, gaze: { target: siteOf("tape", "caseGrip"), recruit: "head" } },
  pace: { approach: 0.9, draw: 1.2, lock: 0.25, read: 1.1, recoil: 0.9, withdraw: 0.7 },
} as const satisfies Craft.IMeasure;

const blockProp = (): Prop => inHand("block", AutoMovieArchetypeWoodworkingTool.create({
  location: LOCATION, id: "block", kind: "sandingBlock", ...AutoMovieArchetypeWoodworkingTool.REFERENCE.sandingBlock,
}), "right", "grip");
const tapeProp = (): Prop => inHand("tape", AutoMovieArchetypeWoodworkingTool.create({ location: LOCATION, id: "tape", kind: "measuringTape", ...TAPE }), "right", "caseGrip");
function sawPlank(): IMotionFeatureCase {
  const sawing = actingDuring("sawing", "sawed");
  return workCase({
    name: "craft-saw-plank", props: sawhorses(), play: Craft.woodworkSawSandMeasure(SAWING),
    promises: [
      actingOrder("sawing", "sawed"),
      // The teeth stay in the plane of the cut and are deeper at the end.
      { type: "past", point: siteAt("saw", "face"), of: siteAt("plank", "cutLine"), along: X, during: sawing, minimum: -0.002, maximum: 0.002 },
      {
        type: "travel", point: siteAt("saw", "face"), from: actingEvent("sawing"), to: actingEvent("sawed"), measure: "height",
        minimum: -SAWING.depth - 0.002, maximum: 0.002 - SAWING.depth,
      },
      // No part of the thumb, which lies nearest, comes within 12 cm of the teeth.
      { type: "past", point: region("thumbTipLeft"), of: siteAt("saw", "face"), along: X, during: sawing, minimum: 0.12 },
      { type: "meet", a: region("palmLeft"), b: siteAt("plank", "hold"), during: sawing },
      owns("saw", actingDuring("start", "end")), still("plank", "hold", "start", "end"),
      {
        type: "travel", point: region("soleRight"), from: actingEvent("start"), to: actingEvent("sawing"), along: AHEAD,
        minimum: -SAWING.stance.back - 0.01, maximum: 0.01 - SAWING.stance.back,
      },
    ],
  });
}

function sandPlank(): IMotionFeatureCase {
  const onTop = (site: string): IMotionFeaturePromise => ({
    type: "past", point: siteAt("block", site), of: siteAt("plank", "top"), along: UP, during: actingDuring("sanding", "sandingLeft"),
    minimum: -0.002, maximum: 0.002,
  });
  return workCase({
    name: "craft-sand-plank", props: [...planked(0), blockProp()], play: Craft.woodworkSawSandMeasure(SANDING),
    promises: [
      actingOrder("sanding", "sandingLeft", "sweeping", "swept"), onTop("gritFace"), owns("block", actingDuring("start", "end")),
      { type: "meet", a: region("palmLeft"), b: point(0.33, TOP + PLANK.thickness, 0.5), during: actingDuring("sanding", "sandingLeft") },
      { type: "travel", point: region("palmLeft"), from: actingEvent("sweeping"), to: actingEvent("swept"), along: X, minimum: 0.33 },
      still("plank", "top", "start", "end"),
    ],
  });
}

function measurePlank(): IMotionFeatureCase {
  return workCase({
    name: "craft-measure-plank", props: [...planked(END - PLANK.length / 2), tapeProp()], play: Craft.woodworkSawSandMeasure(MEASURING),
    promises: [
      actingOrder("hooked", "drawn", "locked", "read", "unlocked", "recoiled"),
      { type: "meet", a: siteAt("tape", "hookTip"), b: point(END, TOP + PLANK.thickness - CATCH, 0.5), during: actingDuring("hooked", "recoiled") },
      goesTo("tape", "caseGrip", "hooked", "drawn", { ...X, x: -1 }, MEASURING.length - 0.005), still("tape", "caseGrip", "drawn", "unlocked"),
      goesTo("tape", "caseGrip", "unlocked", "recoiled", X, MEASURING.length - 0.005),
      { type: "meet", a: region("thumbPadRight"), b: siteAt("tape", "bladeLockPad"), during: actingDuring("locked", "read") },
      owns("tape", actingDuring("start", "end")),
    ],
  });
}
