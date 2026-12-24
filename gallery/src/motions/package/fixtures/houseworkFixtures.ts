import {
  AutoMovieArchetypeBed, AutoMovieArchetypeBlanket, AutoMovieArchetypeCleaning, AutoMovieArchetypeGarmentStorage, AutoMovieArchetypeIroningSet,
  AutoMovieArchetypeMirror, AutoMovieArchetypeMop, AutoMovieArchetypePillow, AutoMovieArchetypeStageJacket, AutoMovieArchetypeTableware,
  AutoMovieArchetypeVacuumCleaner, AutoMovieArchetypeWateringCan, AutoMovieArchetypeWindow, AutoMovieArchetypeWindowCovering,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget, IAutoMovieMotionPerformance } from "@automovie/interface";
import type { AutoMovieMotionHumanUtensilTasks } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { TOP, UP, X, at, bench, facing, fixture, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/houseworkFixtures.ts", line: 1, column: 1,
};

/** Dishes, a bed, laundry, plants, curtains, blinds, a window, a mirror, a pane and a floor are seen to. */
export function houseworkFixtures(): readonly MotionFixture[] {
  return [
    dishes(), bed(), corner(), hang(), iron(), water(), curtains(), tilt(), lift(), sash(), mirror(), columns(), mopping(), vacuuming(),
  ];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const BACK = { x: 0, y: 0, z: -1 } as const;

function dishes(): MotionFixture {
  /** The top of the plate up and toward the performer, its left rim to the left hand. */
  const shown = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget =>
    facing(x, y, z, { x: 0, y: 0.7, z: -0.7 }, { x: 0, y: 0.7, z: 0.7 });
  const beside = (x: number): IAutoMovieMotionFrameTarget => ({ type: "proportional", of: siteOf("plate", "top"), x: { metres: x } });
  const rest = at(0.2, TOP, 0.55);
  const lay = at(-0.25, TOP, 0.66);
  return work({
      props: [
      bench(),
      inHand("plate", AutoMovieArchetypeTableware.create({ location: LOCATION, id: "plate", kind: "plate", model: "dinnerPlate" }, 1), "left", "leftRim"),
      inHand("sponge", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "sponge", kind: "sponge", mass: 0.02 }, 1), "right", "grip"),
      loose("towel", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "towel", kind: "cloth" }, 1), lay),
    ],
      play: act("washAndDryDishes", {
      dish: "plate", sponge: "sponge", hand: "right",
      faces: [
        { site: "top", held: shown(0.04, 1.08, 0.42), radius: 0.05, turns: 3, seconds: 1.8 },
        // The underside to the right hand, over the rim that the left hand keeps.
        {
          site: "underside", held: facing(0, 1.1, 0.36, { x: -0.8, y: -0.3, z: 0.5 }, { x: 0, y: -0.857, z: -0.514 }),
          radius: 0.04, turns: 2, seconds: 1.4,
        },
      ],
      rinse: { held: shown(0.04, 1.02, 0.5), seconds: 0.8 },
      dry: {
        towel: "towel", grip: "grip", face: "face", held: shown(0.04, 1.08, 0.42), from: beside(0.05), to: beside(-0.05), count: 3,
        rests: { sponge: { type: "rest", on: world(-0.3, TOP, 0.48) }, towel: { type: "rest", on: { type: "world", transform: lay } } },
        pace: { leave: 0.7, clear: 0.4, reach: 0.6, raise: 0.8, wipe: 2.1, lower: 0.8, withdraw: 0.5 },
      },
      rest: { type: "rest", on: { type: "world", transform: rest } }, pace: { approach: 0.9, turn: 0.7, lower: 0.8, withdraw: 0.6 },
    }),
  });
}

/** The height of the mattress. */
const BED = 0.6;

/** Bent over the bed from the hips, which go back over the feet. */
const BENT = { lean: { degrees: 60, azimuth: 0, back: 0.15 } } as const;

function single(): IAutoMovieMotionPerformance.IProp {
  return fixture(
    "bed", AutoMovieArchetypeBed.create({ location: LOCATION, id: "bed", kind: "single", height: BED, thickness: 0.2, mass: 45 }, 1), at(0, 0, 0.82, 90),
  );
}

function bed(): MotionFixture {
  const sweep = (side: 1 | -1) => ({ from: world(side * 0.14, BED + 0.02, 0.56), to: world(side * 0.34, BED + 0.02, 0.56) });
  /** A pillow whose corners are to the performer. */
  const lying = (z: number) => at(0, 0.02, z, 180);
  /** It hangs from those corners, its broad face to the performer. */
  const hanging = (y: number) => at(0, y, 0.5, 180, { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 });
  return work({
      props: [
      single(),
      loose("cover", AutoMovieArchetypeBlanket.create({
        location: LOCATION, id: "cover", kind: "throw", width: 0.7, length: 0.7, thickness: 0.02, arealMass: 0.4,
      }), at(0, BED, 0.9)),
      loose("pillow", AutoMovieArchetypePillow.create({ location: LOCATION, id: "pillow", kind: "bed", ...AutoMovieArchetypePillow.REFERENCE.bed }), at(0, BED + 0.02, 0.8, 180)),
    ],
      play: act("makeBed", {
      stages: [
        {
          kind: "smoothSheet", name: "cover", cover: "cover", grips: { left: "topEdgeLeft", right: "topEdgeRight" }, on: world(0, BED, 0),
          lying: at(0, 0, 0.9), drawn: at(0, 0, 0.78), sweeps: { left: sweep(1), right: sweep(-1) }, count: 2, body: BENT,
          pace: { reach: 0.9, draw: 0.7, lay: 0.5, sweep: 1.4, withdraw: 0.5 },
        },
        {
          kind: "fluffPillow", name: "pillow", pillow: "pillow", grips: { left: "rightCornerGrip", right: "leftCornerGrip" }, on: world(0, BED, 0),
          poses: { lying: lying(0.8), up: hanging(0.42), down: hanging(0.26), laid: lying(0.6) }, shakes: 2, body: BENT,
          pace: { reach: 0.8, raise: 0.7, shake: 0.25, lay: 0.8, withdraw: 0.7 },
        },
      ],
    }),
  });
}

/**
 * The hands alone: no bed is staged.
 *
 * @todo Waits for a mattress that yields to a hand, a soft body with contacts. Then the
 *   sheet is tucked between it and the frame of the bed.
 */
function corner(): MotionFixture {
  const below = (x: number, y: number, z: number): IAutoMovieMotionFrameTarget => facing(x, y, z, DOWN, { x: 0, y: 0, z: 1 });
  return work({
      play: act("makeBed", {
      stages: [{
        kind: "tuckCorner", name: "corner", hand: "right", corner: { taken: below(0.2, 0.62, 0.44), lifted: below(0.2, 0.72, 0.44) },
        push: { from: below(-0.12, 0.66, 0.36), to: below(-0.12, 0.66, 0.52) }, count: 2, body: BENT,
        pace: { reach: 0.9, lift: 0.5, push: 1.6, withdraw: 0.8 },
      }],
    }),
  });
}

function hang(): MotionFixture {
  const { clothesHanger, garmentRack } = AutoMovieArchetypeGarmentStorage.REFERENCE;
  /** The top of the rail, along the breadth of the performer. */
  const rail = garmentRack.height - 0.5 * garmentRack.postDiameter + 0.5 * garmentRack.railDiameter;
  /** The wearer's back of the jacket beside the bar of the hanger and below it. */
  const threaded = (x: number, y: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: siteOf("hanger", "trouserBar"), x: { metres: x }, y: { metres: -y },
  });
  return work({
      props: [
      fixture("rack", AutoMovieArchetypeGarmentStorage.create({ location: LOCATION, id: "rack", kind: "garmentRack", ...garmentRack }), at(0, 0, 0.5)),
      inHand("hanger", AutoMovieArchetypeGarmentStorage.create({ location: LOCATION, id: "hanger", kind: "clothesHanger", ...clothesHanger }), "right", "trouserBar"),
      inHand("jacket", AutoMovieArchetypeStageJacket.create({
        location: LOCATION, id: "jacket", mass: 0.46, width: 0.42, depth: 0.32, sleeveWidth: 0.2, sleeveLength: 0.04, length: 0.55, zipTravel: 0.15,
      }), "left", "hold"),
    ],
      play: act("hangAndIronLaundry", {
      // The fronts of the hanger and of the jacket to the performer, the hook up.
      mode: "hang", hanger: "hanger", hand: "right", held: facing(-0.05, 1.4, 0.42, DOWN, { x: 0, y: 0, z: 1 }), garment: "jacket",
      threads: [{ site: "wear", at: threaded(0.06, 0.08) }, { site: "wear", at: threaded(-0.03, 0.03) }], carries: "trouserBar",
      // A hook goes over the rail with the hanger square to it.
      rail: { type: "rest", on: facing(-0.05, rail, 0.5, DOWN, X) }, body: { gaze: { target: siteOf("hanger", "hook"), recruit: "head" } },
      pace: { thread: 0.8, seat: 0.4, clear: 0.6, lift: 1, withdraw: 0.6 },
    }),
  });
}

function iron(): MotionFixture {
  const { clothesIron, ironingBoard } = AutoMovieArchetypeIroningSet.REFERENCE;
  const heel = { x: -0.41, y: 0.8775, z: 0.48 } as const;
  const board = ironingBoard.height;
  return work({
      props: [
      // The rest for the iron to the right hand, the nose of the board to the left.
      fixture("board", AutoMovieArchetypeIroningSet.create({ location: LOCATION, id: "board", kind: "ironingBoard", ...ironingBoard }), at(0.3, 0, heel.z, 90)),
      // It stands on its heel, the handle to the performer.
      loose("iron", AutoMovieArchetypeIroningSet.create({ location: LOCATION, id: "iron", kind: "clothesIron", ...clothesIron }), at(
        heel.x, heel.y + 0.5 * clothesIron.soleLength,
        heel.z + 0.5 * (clothesIron.soleThickness + clothesIron.bodyHeight + clothesIron.handleHeight), -90, X,
      )),
    ],
      play: act("hangAndIronLaundry", {
      mode: "iron", iron: "iron", hand: "right", on: world(0.02, board, heel.z, 90),
      points: [{ x: 0.03, y: 0, z: -0.12 }, { x: 0.03, y: 0, z: 0.14 }, { x: -0.03, y: 0, z: 0.14 }, { x: -0.03, y: 0, z: -0.12 }], passes: 2,
      flat: world(0.42, board, 0.4), steam: { seconds: 0.6, after: 0.8 }, rest: { type: "rest", on: facing(heel.x, heel.y, heel.z, DOWN, BACK) },
      pace: { reach: 0.9, lay: 0.8, iron: 2, stand: 0.9, withdraw: 0.6 },
    }),
  });
}

function water(): MotionFixture {
  const soil = TOP + 0.2;
  const [gap, sweep] = [0.15, 0.04] as const;
  const lay = at(-0.32, TOP, 0.55);
  const plants = [{ name: "fern", x: -0.12 }, { name: "herb", x: 0.18 }] as const;
  return work({
      props: [
      bench(), loose("can", AutoMovieArchetypeWateringCan.create({ location: LOCATION, id: "can", ...AutoMovieArchetypeWateringCan.REFERENCE }), lay),
    ],
      play: act("waterPlant", {
      can: "can", hand: "right", grip: "topHandle", tilt: 30, rest: { type: "rest", on: { type: "world", transform: lay } },
      plants: plants.map(({ name, x }) => ({
        name, at: world(x, soil, 0.86), gap, sweep, count: 2, seconds: { way: 1, pour: 2 },
        body: { gaze: { target: world(x, soil, 0.86), recruit: "head" } },
      })),
      pace: { reach: 0.8, tip: 0.6, lower: 0.9, withdraw: 0.6 },
    }),
  });
}

const { REFERENCE: COVERING, create: createCovering } = AutoMovieArchetypeWindowCovering;

function curtains(): MotionFixture {
  return work({
      props: [fixture("curtain", createCovering({ location: LOCATION, id: "curtain", kind: "curtain", ...COVERING.curtain }), at(0, 0, 0.5, 180))],
      play: act("operateCurtainsAndWindow", {
      kind: "curtain", prop: "curtain", hand: "right", both: true, travels: [{ travel: 0.42, seconds: 1.2 }], pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
  });
}

function blinds(x: number): IAutoMovieMotionPerformance.IProp {
  return fixture("blinds", createCovering({ location: LOCATION, id: "blinds", kind: "blinds", ...COVERING.blinds }), at(x, 0, 0.5, 180));
}

function tilt(): MotionFixture {
  return work({
      props: [blinds(0.3)],
      play: act("operateCurtainsAndWindow", {
      kind: "blindsTilt", prop: "blinds", hand: "right", travels: [{ travel: 40, seconds: 0.6, hold: 0.4 }, { travel: 10, seconds: 0.5 }],
      pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
  });
}

function lift(): MotionFixture {
  return work({
      props: [blinds(-0.3)],
      play: act("operateCurtainsAndWindow", {
      kind: "blindsLift", prop: "blinds", hand: "left", travels: [{ travel: 0.4, seconds: 1 }], pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
  });
}

function sash(): MotionFixture {
  const model = AutoMovieArchetypeWindow.create({ location: LOCATION, id: "window", kind: "hung", width: 0.9, height: 1.05, sillHeight: 0.914, mass: 40, travel: 0.4 }, 1);
  return work({
      props: [fixture("window", model, at(0, 0, 0.55, 180))],
      play: act("operateCurtainsAndWindow", {
      kind: "window", prop: "window", hand: "right", travels: [{ travel: 0.35, seconds: 1.3 }],
      // On the lower rail of the sash beside the handle, 2 cm behind it.
      palm: { type: "proportional", of: siteOf("window", "handle"), x: { metres: -0.2 }, y: { metres: -0.02 } },
      pace: { reach: 0.8, settle: 0.2, withdraw: 0.6 },
    }),
  });
}

/** A cloth goes over a mirror from side to side and down, and then round on one spot. */
function mirror(): MotionFixture {
  const [side, clear, radius] = [0.14, 0.06, 0.05] as const;
  return work({
      props: [
      fixture("mirror", AutoMovieArchetypeMirror.create({ location: LOCATION, id: "mirror", kind: "wall", size: "24x36", bottom: 0.95, mass: 9 }), at(0, 0, 0.55, 180)),
      inHand("cloth", AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "cloth", kind: "cloth" }, 1), "right", "grip"),
    ],
      play: act("wipeVerticalAndGlass", {
      on: { type: "proportional", of: siteOf("mirror", "face"), axes: "world", facing: { y: BACK, z: UP } }, hand: "right", tool: { prop: "cloth", site: "face" },
      passes: [
        { pattern: "serpentine", rows: [0.2, 0.1, 0], from: side, to: -side, seconds: 2.4 },
        { pattern: "circularBuff", left: -0.05, up: -0.15, radius, turns: 3, seconds: 1.8, body: { gaze: { target: siteOf("mirror", "face"), recruit: "head" } } },
      ],
      clear, pace: { approach: 0.9, lift: 0.3, way: 0.4, withdraw: 0.6 },
    }),
  });
}

/** The hand alone, down two columns of a pane with a step to the left between them. */
function columns(): MotionFixture {
  const [top, bottom, clear, step] = [0.25, -0.25, 0.06, 0.3] as const;
  const middle = 1.35;
  const pane = 0.5;
  /** A sole beside the place it has as the act opens. */
  const beside = (site: "soleLeft" | "soleRight"): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site }, axes: "heading", x: { metres: step },
  });
  return work({
      play: act("wipeVerticalAndGlass", {
      on: facing(0, middle, pane, BACK, UP), hand: "right",
      passes: [
        { pattern: "squeegeeVertical", column: -0.12, top, bottom, seconds: 1.2 },
        {
          pattern: "squeegeeVertical", column: -0.12 + step, top, bottom, seconds: 1.2,
          step: { first: "left", to: { left: beside("soleLeft"), right: beside("soleRight") }, seconds: 0.5 },
        },
      ],
      clear, lift: 0.04, pace: { approach: 0.9, lift: 0.3, way: 0.6, withdraw: 0.6 },
    }),
  });
}

/** Metres of each stroke along the floor and of each step. */
const [STROKE, STEP] = [0.3, 0.3] as const;

/** The strokes of a cleaning tool that starts here and goes on by half a step at each pass. */
function passes(x: number, z: number): AutoMovieMotionHumanUtensilTasks.IFloorPass[] {
  const sole = (site: "soleLeft" | "soleRight"): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site }, axes: "heading", z: { metres: STEP },
  });
  return [
    { at: world(x, 0, z), step: { side: "left", to: sole("soleLeft") } },
    { at: world(x, 0, z + 0.5 * STEP), step: { side: "right", to: sole("soleRight") } },
  ];
}

function mopping(): MotionFixture {
  const near = at(0, 0, 0, -35, X);
  return work({
      props: [loose("mop", AutoMovieArchetypeMop.create({
      location: LOCATION, id: "mop", width: 0.3, length: 1.39, shaftDiameter: 0.025, mass: 0.7, upperGripHeight: 1.02, lowerGripHeight: 0.75,
    }), at(0, 0, 0.55, -35, X))],
      play: act("cleanFloorAlongPath", {
      mode: "mop", tool: "mop", grips: { left: "upperGrip", right: "lowerGrip" }, taken: true, near, far: at(0, 0, STROKE, -25, X),
      passes: passes(0, 0.55), lift: 0.03, body: { gaze: { target: siteOf("mop", "face"), recruit: "head" } }, pace: { approach: 0.8, out: 0.8, back: 0.6 },
    }),
  });
}

function vacuuming(): MotionFixture {
  return work({
      props: [inHand("vacuum", AutoMovieArchetypeVacuumCleaner.create({
      location: LOCATION, id: "vacuum", ...AutoMovieArchetypeVacuumCleaner.REFERENCE,
    }, 1), "right", "handle", { neckHinge: 40 })],
      play: act("cleanFloorAlongPath", {
      mode: "vacuum", tool: "vacuum", hand: "right", grip: "handle", near: at(0, 0, 0), far: at(0, 0, STROKE), passes: passes(-0.2, 0.75), lift: 0.03,
      body: { lean: { degrees: 5, azimuth: 45 }, gaze: { target: siteOf("vacuum", "floorHead"), recruit: "head" } }, pace: { approach: 0.8, out: 0.9, back: 0.7 },
    }),
  });
}
