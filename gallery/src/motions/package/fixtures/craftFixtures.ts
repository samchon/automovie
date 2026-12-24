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
    work({ props: studio(), play: act("workSurface", PAINTING) }),
    work({
      props: [chair(), fixture("wheel", AutoMovieArchetypePotteryWheel.create({ location: LOCATION, id: "wheel" }), WHEEL)],
      before: [sit("chair")], play: act("throwClay", THROWING),
    }),
    work({ props: stand(), play: act("workSurface", SMEARING) }),
    work({
      props: [...stand(), inHand("loop", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "loop", kind: "loopTool" }), "right", "grip")],
      play: act("workSurface", CARVING),
    }),
    work({ props: sawhorses(), play: act("workSurface", SAWING) }),
    work({ props: [...planked(0), blockProp()], play: act("workSurface", SANDING) }),
    work({ props: [...planked(END - PLANK.length / 2), tapeProp()], play: act("measureByTape", MEASURING) }),
  ];
}

function studio(): readonly Prop[] {
  return [
    fixture("easel", AutoMovieArchetypeEasel.create({ location: LOCATION, width: 0.5, height: 0.6, centre: 1.25, mass: 4 }), at(0, 0, 0.62)),
    inHand("brush", AutoMovieArchetypeCraftTool.create({ location: LOCATION, id: "brush", kind: "paintbrush" }), "right", "grip"),
    inHand("palette", AutoMovieArchetypePalette.create({ location: LOCATION, id: "palette", kind: "palette" }), "left", "hold"),
  ];
}

/** Once round in the paint, 12 mm about a place on the palette. */
const DIP = { x: 0, z: 0.03, radius: 0.012 } as const;
const dip = (name: string) => ({
  name, on: siteOf("palette", "face"), approach: 0.7, clear: { metres: 0.03, seconds: 0.2 },
  attitude: { forward: { x: 0.4, y: -1, z: 0.3 }, up: { x: 0, y: 0.3, z: 1 } },
  path: {
    type: "through", from: { x: DIP.x, z: DIP.z + DIP.radius },
    ways: [
      { to: { x: DIP.x + DIP.radius, z: DIP.z }, seconds: 0.2 }, { to: { x: DIP.x, z: DIP.z - DIP.radius }, seconds: 0.2 },
      { to: { x: DIP.x - DIP.radius, z: DIP.z }, seconds: 0.2 }, { to: { x: DIP.x, z: DIP.z + DIP.radius }, seconds: 0.2 },
    ],
  },
} as const);

const ON_CANVAS = {
  on: siteOf("easel", "canvas"), approach: 0.7, clear: { metres: 0.06, seconds: 0.25 },
  attitude: { forward: { x: 0.3, y: -1, z: 0.4 }, up: { x: 0, y: 0.3, z: 1 } },
} as const;

/** Metres the bristles come off the canvas between two dabs. */
const LIFT = 0.02;

/** A row of three dabs, a sweep across and a fine line with the little finger on the canvas, each with fresh paint, then two feet back. */
const PAINTING = {
  hand: "right", by: { type: "tool", prop: "brush", site: "tip" }, withdraw: 0.6,
  passes: [
    dip("dip1"),
    {
      ...ON_CANVAS, name: "dabs",
      path: {
        type: "through", from: { x: -0.05, y: LIFT, z: 0.02 },
        ways: [
          { to: { x: -0.05, z: 0.02 }, seconds: 0.2 }, { to: { x: -0.03, y: LIFT, z: 0.03 }, seconds: 0.2 },
          { to: { x: -0.01, z: 0.035 }, seconds: 0.2 }, { to: { x: 0.01, y: LIFT, z: 0.04 }, seconds: 0.2 },
          { to: { x: 0.03, z: 0.05 }, seconds: 0.2 },
        ],
      },
    },
    dip("dip2"),
    { ...ON_CANVAS, name: "sweep", path: { type: "through", from: { x: 0.08, z: -0.04 }, ways: [{ to: { x: -0.12 }, seconds: 0.9 }] } },
    dip("dip3"),
    {
      ...ON_CANVAS, name: "detail", brace: { digit: "littleTip", at: { x: -0.07, z: -0.08 } },
      path: { type: "through", from: { x: -0.03, z: -0.02 }, ways: [{ to: { x: -0.02 }, seconds: 1 }] },
    },
  ],
  other: {
    type: "held", prop: "palette", site: "face", level: true,
    at: { out: 0.6, up: -0.9, ahead: 1, y: { x: 0, y: 1, z: 0 }, z: { x: 0.5, y: 0, z: 1 } },
  },
  looks: [
    { target: siteOf("palette", "face"), from: "start", until: "dip1Left" }, { target: siteOf("easel", "canvas"), from: "dip1Left", until: "dabsClear" },
    { target: siteOf("palette", "face"), from: "dabsClear", until: "dip2Left" }, { target: siteOf("easel", "canvas"), from: "dip2Left", until: "sweepClear" },
    { target: siteOf("palette", "face"), from: "sweepClear", until: "dip3Left" }, { target: siteOf("easel", "canvas"), from: "dip3Left", until: "returned" },
  ],
  moments: [
    { name: "backing", seconds: 0.45 }, { name: "backed", seconds: 0.45 }, { name: "appraising", seconds: 1.2 },
    { name: "returning", seconds: 0.45 }, { name: "returned", seconds: 0.45 },
  ],
  tilt: { degrees: 8, start: "backed", reached: "appraising", leave: "returning", end: "returned" },
  steps: {
    lift: 0.04,
    falls: [
      { foot: "right", ahead: -0.25, leave: "backing", land: "backed" }, { foot: "left", ahead: -0.25, leave: "backed", land: "appraising" },
      { foot: "left", ahead: 0, leave: "returning", land: "returned" }, { foot: "right", ahead: 0, leave: "returned", land: "end" },
    ],
  },
} as const satisfies Craft.IWorkSurface;

/** The wheel stands before the potter's knees, its clay 6 cm round. */
const WHEEL = at(0, 0, 0.56);

/** The clay lies 6 cm about the axis and its wall is 8 mm thick. */
const OUT = 0.06;
const IN = 0.052;
const LEFTWARD = { out: X, fingers: { x: 0, y: -0.2, z: 1 } } as const;
const RIGHTWARD = { out: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: -0.2, z: 1 } } as const;

/** The palms centre the clay, the thumbs open it from the middle, the fingers draw its wall up, and the palms stroke that wall into shape. */
const THROWING = {
  axis: { type: "root", entity: "wheel" }, rim: siteOf("wheel", "outside"), brace: true, withdraw: 0.8,
  passes: [
    {
      name: "center", approach: 1, seconds: 1.6,
      hands: {
        left: { from: { surface: "palm", x: OUT, z: 0, up: -0.04, ...LEFTWARD } },
        right: { from: { surface: "palm", x: -OUT, z: 0, up: -0.04, ...RIGHTWARD } },
      },
    },
    {
      name: "open", approach: 0.8, seconds: 1.6,
      // The left thumb presses the wall from inside towards the left, and its face looks to the axis.
      hands: {
        left: { from: { surface: "thumbPad", x: 0.015, z: 0, up: -0.01, ...RIGHTWARD }, to: { surface: "thumbPad", x: IN, z: 0, up: -0.01, ...RIGHTWARD } },
        right: { from: { surface: "thumbPad", x: -0.015, z: 0, up: -0.01, ...LEFTWARD }, to: { surface: "thumbPad", x: -IN, z: 0, up: -0.01, ...LEFTWARD } },
      },
    },
    {
      name: "pull", approach: 0.8, seconds: 2.4,
      hands: {
        left: { from: { surface: "middlePad", x: -IN, z: 0, up: -0.015, out: X, fingers: { x: 0, y: -1, z: 0.3 } } },
        right: { from: { surface: "middlePad", x: -OUT, z: 0, up: -0.015, out: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: -0.4, z: 1 } } },
      },
    },
    {
      name: "shape", approach: 0.8, seconds: 1.6,
      hands: {
        left: { from: { surface: "palm", x: OUT, z: 0, up: -0.08, ...LEFTWARD }, to: { surface: "palm", x: OUT, z: 0, up: -0.04, ...LEFTWARD } },
        right: { from: { surface: "palm", x: -OUT, z: 0, up: -0.08, ...RIGHTWARD }, to: { surface: "palm", x: -OUT, z: 0, up: -0.04, ...RIGHTWARD } },
      },
    },
  ],
  drives: [
    // Two and a half turns a second over the 11.4 seconds.
    { prop: "wheel", articulation: "head", keys: [{ time: "start", travel: 0 }, { time: "end", travel: 10260 }] },
    { prop: "wheel", articulation: "raise", keys: [{ time: "pull", travel: 0, stop: true }, { time: "pullDone", travel: 0.07, stop: true }] },
  ],
  body: { lean: 22, gaze: { target: siteOf("wheel", "outside"), recruit: "head" } },
} as const satisfies Craft.IThrowClay;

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

/** A mark across the near face of the clay at a height over the disc, over the curve of that face. */
const mark = (name: string, up: number, forward: IAutoMovieVector3, upper: IAutoMovieVector3) => ({
  name, on: facing(0, STAND.height + up, 0.45 - CHORD, { x: 0, y: 0, z: -1 }, UP), approach: 0.7, attitude: { forward, up: upper },
  path: {
    type: "through", from: { x: -HALF },
    ways: [{ to: { y: RADIUS - CHORD }, seconds: 0.45 }, { to: { x: HALF }, seconds: 0.45 }],
  },
  clear: { metres: 0.04, seconds: 0.2 },
} as const);

/** The thumb smears the clay twice, with a turn of the stand in between. */
const SMEARING = {
  hand: "right", by: { type: "hand", surface: "thumbPad" }, withdraw: 0.6,
  passes: [
    mark("mark1", 0.09, { x: 0.6, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }), mark("mark2", 0.075, { x: 0.6, y: 0, z: 1 }, { x: 0, y: -1, z: 0 }),
  ],
  other: {
    type: "turned", prop: "stand", articulation: "turn", handle: "rim",
    keys: [{ time: "mark1Clear", travel: 0, stop: true }, { time: "mark2", travel: 35, stop: true }],
  },
  looks: [{ target: siteOf("clay", "rimTop"), from: "start", until: "mark2Clear" }],
} as const satisfies Craft.IWorkSurface;

/** The loop of a tool takes clay off in the same place, while the other hand keeps the stand from turning. */
const CARVING = {
  hand: "right", by: { type: "tool", prop: "loop", site: "tip" }, withdraw: 0.6,
  passes: [mark("mark1", 0.09, { x: 0.4, y: -1, z: 0.2 }, { x: 0, y: 0.2, z: 1 })],
  other: { type: "turned", prop: "stand", articulation: "turn", handle: "rim", keys: [{ time: "mark1", travel: 0, stop: true }] },
  looks: [{ target: siteOf("clay", "rimTop"), from: "start", until: "mark1Clear" }],
} as const satisfies Craft.IWorkSurface;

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

/** Six strokes of 26 cm at 45 degrees, each 2 mm deeper, the right foot back. */
const SLOPE = 45;
const STROKE = 0.26;
const DEPTH = 0.012;
const SAWING = {
  hand: "right", by: { type: "tool", prop: "saw", site: "face" }, withdraw: 0.9,
  passes: [{
    name: "sawing", approach: 1, clear: { metres: 0.05, seconds: 0.3 },
    // The plank is turned about, and the cut goes away from the carpenter. The blade's line slopes down ahead.
    on: { type: "proportional", of: { type: "offset", of: siteOf("plank", "cutLine"), transform: at(0, 0, 0, 180) }, yaw: 90, pitch: SLOPE },
    path: { type: "strokes", from: { z: -STROKE / 2 }, to: { z: STROKE / 2 }, count: 6, seconds: { out: 0.4, back: 0.5 }, step: { y: -DEPTH / 6 } },
    attitude: { forward: X, up: { x: 0, y: -1, z: 0 } },
  }],
  other: { type: "laid", surface: "palm", places: [{ on: siteOf("plank", "hold"), from: "sawing", until: "sawingClear" }] },
  steps: {
    lift: 0.04,
    falls: [{ foot: "right", ahead: -0.3, leave: "start", land: "sawing" }, { foot: "right", ahead: 0, leave: "sawingClear", land: "end" }],
  },
  body: { lean: 30 }, looks: [{ target: siteOf("plank", "cutLine"), from: "start", until: "sawingClear" }],
} as const satisfies Craft.IWorkSurface;

/** The plank on the bench, moved along it by so many metres. */
function planked(x: number): readonly Prop[] {
  return [
    bench(),
    fixture("plank", AutoMovieArchetypeWoodStock.create({ location: LOCATION, id: "plank", kind: "board", ...PLANK }), at(x, TOP, 0.5)),
  ];
}

/** Ten quick strokes of 22 cm along the grain, and the dust swept away with the left palm. */
const SANDING = {
  hand: "right", by: { type: "tool", prop: "block", site: "gritFace" }, withdraw: 0.7,
  passes: [{
    name: "sanding", approach: 0.8, on: siteOf("plank", "hold"), attitude: { forward: { x: 0, y: 0, z: 1 }, up: { x: 0, y: -1, z: 0 } },
    path: { type: "strokes", from: { z: -0.02 }, to: { z: 0.2 }, count: 10, seconds: { out: 0.2, back: 0.2 } },
    clear: { metres: 0.05, seconds: 0.2 },
  }],
  moments: [{ name: "sweeping", seconds: 0.8 }, { name: "swept", seconds: 0.7 }],
  other: {
    type: "laid", surface: "palm",
    places: [
      { on: facing(0.33, TOP + PLANK.thickness, 0.5, UP, AHEAD), from: "sanding", until: "sandingLeft" },
      { on: facing(0.02, TOP + PLANK.thickness, 0.5, UP, AHEAD), from: "sweeping" }, { on: facing(0.36, TOP + PLANK.thickness, 0.5, UP, AHEAD), from: "swept" },
    ],
  },
  body: { lean: 15 }, looks: [{ target: siteOf("plank", "hold"), from: "start", until: "sandingLeft" }],
} as const satisfies Craft.IWorkSurface;

/** The end of the plank stands 30 cm to the left, and the case goes 40 cm to the right of it. */
const END = 0.3;
const CATCH = 0.002;
const MEASURING = {
  tape: "tape", hand: "right", length: 0.4,
  // The hook hangs 2 mm over the edge. Its case stands as low as the hook, so more would sink the case into the wood.
  end: { type: "proportional", of: siteOf("plank", "measureEnd"), z: { metres: PLANK.thickness / 2 - CATCH } },
  hook: { at: facing(END + 4 * TAPE.bladeThickness, TOP + PLANK.thickness + 0.006, 0.5, X, AHEAD), surface: "indexPad" },
  body: { lean: 20, gaze: { target: siteOf("tape", "caseGrip"), recruit: "head" } },
  pace: { approach: 0.9, draw: 1.2, lock: 0.25, read: 1.1, recoil: 0.9, withdraw: 0.7 },
} as const satisfies Craft.IMeasureByTape;

const blockProp = (): Prop => inHand("block", AutoMovieArchetypeWoodworkingTool.create({
  location: LOCATION, id: "block", kind: "sandingBlock", ...AutoMovieArchetypeWoodworkingTool.REFERENCE.sandingBlock,
}), "right", "grip");
const tapeProp = (): Prop => inHand("tape", AutoMovieArchetypeWoodworkingTool.create({ location: LOCATION, id: "tape", kind: "measuringTape", ...TAPE }), "right", "caseGrip");
