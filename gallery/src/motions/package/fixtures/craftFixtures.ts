import {
  AutoMovieArchetypeClayWorkpiece, AutoMovieArchetypeCraftTool, AutoMovieArchetypeEasel, AutoMovieArchetypeHandSaw, AutoMovieArchetypePalette,
  AutoMovieArchetypePotteryWheel, AutoMovieArchetypeWoodStock, AutoMovieArchetypeWoodworkingTool, AutoMovieArchetypeSculptingStand,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieMotionHumanCraft as Craft } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

type Prop = IAutoMovieMotionPerformance.IProp;

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, UP, X, at, bench, chair, facing, fixture, inHand, loose, sit, siteOf, work } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/craftFixtures.ts", line: 1, column: 1,
};

/** Three strokes on a canvas with a look at them from further back, clay on a wheel and on a stand, and a plank sawn, sanded and measured. */
export function craftFixtures(): readonly MotionFixture[] {
  return [
    work({ props: studio(), play: act("paintAtEasel", PAINTING) }),
    work({
      props: [chair(), fixture("wheel", AutoMovieArchetypePotteryWheel.create({ location: LOCATION, id: "wheel" }), WHEEL)],
      before: [sit("chair")], play: act("sculptClay", THROWING),
    }),
    work({ props: stand(), play: act("sculptClay", SMEARING) }),
    work({
      props: [...stand(), inHand("loop", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "loop", kind: "loopTool" }), "right", "grip")],
      play: act("sculptClay", CARVING),
    }),
    work({ props: sawhorses(), play: act("woodworkSawSandMeasure", SAWING) }),
    work({ props: [...planked(0), blockProp()], play: act("woodworkSawSandMeasure", SANDING) }),
    work({ props: [...planked(END - PLANK.length / 2), tapeProp()], play: act("woodworkSawSandMeasure", MEASURING) }),
  ];
}

function studio(): readonly Prop[] {
  return [
    fixture("easel", AutoMovieArchetypeEasel.create({ location: LOCATION, width: 0.5, height: 0.6, centre: 1.25, mass: 4 }), at(0, 0, 0.62)),
    inHand("brush", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "brush", kind: "paintbrush" }), "right", "grip"),
    inHand("palette", AutoMovieArchetypePalette.create({ location: LOCATION, id: "palette", kind: "palette" }), "left", "hold"),
  ];
}

/** Dabs, a sweep and a fine line, each with fresh paint. */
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
    bench(),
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
