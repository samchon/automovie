import {
  AutoMovieArchetypeGardenTool, AutoMovieArchetypeShovel, AutoMovieArchetypeSpinningRod,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget } from "@automovie/interface";
import type { AutoMovieMotionHumanOutdoor as Outdoor } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, UP, X, at, facing, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/outdoorFixtures.ts", line: 1, column: 1,
};

/** A bed is dug and planted at the feet, and a rod is cast, wound and pumped over water ahead. */
export function outdoorFixtures(): readonly MotionFixture[] {
  return [dig(), plant(), cast("castOverhead"), cast("castSidearm"), reel(), fight()];
}

function dig(): MotionFixture {
  const stand = at(-0.1, 0, 0.46);
  /** The loaded shovel level at the hip, and the same after the turn to the left. */
  const loaded = at(-0.2, 0.35, 0.92, -48, X);
  const swung: IAutoMovieMotionFrameTarget = { type: "offset", of: world(0, 0, 0, 60), transform: loaded };
  const scoop: Outdoor.IScoop = {
    onSoil: stand, sunk: at(-0.1, -0.2, 0.46), pried: at(-0.1, -0.17, 0.5, -16, X), lifted: loaded,
    swung, dumped: { type: "offset", of: swung, transform: at(0, 0, 0, 60) }, turn: 60,
  };
  return work({
      props: [loose("shovel", AutoMovieArchetypeShovel.create({
      location: LOCATION, id: "shovel", width: 0.22, length: 1.12, crossbar: 0.11, shaftDiameter: 0.035, mass: 2.3,
    }, 1), stand)],
      play: act("gardenDigAndPlant", {
      type: "shovelDig", shovel: "shovel", hand: "right", lower: 0.2, reach: 0.8, foot: "right",
      // The top of the blade, beside the shaft.
      tread: { type: "offset", of: siteOf("shovel", "face"), transform: at(-0.06, -0.29, 0, 180, X) },
      stance: world(-0.1, 0, 0.1), lift: 0.08, weight: 0.6, frame: world(0, 0, 0),
      scoops: [scoop, scoop], bend: { knees: 45, pitch: 25 },
      pace: { set: 0.9, step: 0.5, drive: 0.5, pry: 0.7, lift: 0.9, swing: 0.8, tip: 0.4, shake: 0.3 }, rest: stand,
    }),
  });
}

function plant(): MotionFixture {
  const { REFERENCE, create } = AutoMovieArchetypeGardenTool;
  const beside = at(-0.24, 0, 0.42);
  const pot = at(0.28, 0, 0.5);
  /** The inside of the scoop, its tip ahead and down or level with a load. */
  const biting = facing(-0.02, 0.01, 0.6, { x: 0, y: 0.6, z: 0.8 }, { x: 0, y: -0.8, z: 0.6 });
  const sunk = facing(-0.02, -0.05, 0.62, { x: 0, y: 0.8, z: 0.6 }, { x: 0, y: -0.6, z: 0.8 });
  const level = facing(-0.02, 0.12, 0.6, UP, AHEAD);
  const heaped = facing(-0.22, 0.12, 0.64, { x: -0.8, y: -0.6, z: 0 }, AHEAD);
  return work({
      before: [act("kneel", { kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hold: 0.3, rise: false, posture: "entered" })],
      props: [
      loose("trowel", create({ location: LOCATION, id: "trowel", kind: "handTrowel", ...REFERENCE.handTrowel }), beside),
      loose("seedling", create({ location: LOCATION, id: "seedling", kind: "seedlingPlug", ...REFERENCE.seedlingPlug }), pot),
    ],
      play: act("gardenDigAndPlant", {
      type: "plantSeedling", hand: "right", bow: 35,
      dig: {
        trowel: "trowel", reach: 0.8, way: 0.6, withdraw: 0.3, rest: { type: "rest", on: { type: "world", transform: beside } },
        strokes: [
          { name: "bitten", blade: biting, seconds: 0.6 }, { name: "scooped", blade: sunk, seconds: 0.4 },
          { name: "raised", blade: level, seconds: 0.5 }, { name: "heaped", blade: heaped, seconds: 0.5 },
        ],
      },
      plant: {
        seedling: "seedling", under: "left", over: at(0, 0.14, 0.6), set: at(0, -0.06, 0.6), frame: world(0, 0, 0), reach: 0.8, way: 0.8, lower: 0.6,
      },
      firm: { bed: world(0, 0.01, 0.6), from: 0.18, to: 0.08, press: 0.015, reach: 0.4, draw: 0.7, push: 0.4, withdraw: 0.6 },
    }),
  });
}

/** A rod of 2.1 metres in the right hand. */
function rod() {
  return inHand("rod", AutoMovieArchetypeSpinningRod.create({
    location: LOCATION, id: "rod", length: 2.1, maximumLength: 2.4, mass: 0.4, gripDiameter: 0.025, retrieve: 0.75, crank: 0.05,
  }, 1), "right", "grip", { crank: 0 });
}

const WATER = [0, 0.2, 12] as const;

function cast(style: "castOverhead" | "castSidearm"): MotionFixture {
  return work({
      props: [rod()],
      play: act(style, {
      rod: "rod", hand: "right", target: world(...WATER), turn: -20,
      pace: { back: 0.7, wait: 0.15, snap: 0.25, follow: 0.3, watch: 1 },
    }),
  });
}

/** The rod at 40 degrees over the water, and drawn up or let down from there. */
const READY = { out: 0.7, up: -0.5, ahead: 1.05, y: { x: 0, y: -0.766, z: 0.643 }, z: X } as const satisfies Outdoor.Place;
const RAISED = { out: 0.7, up: -0.25, ahead: 0.85, y: { x: 0, y: -0.342, z: 0.94 }, z: X } as const satisfies Outdoor.Place;

function reel(): MotionFixture {
  return work({
      props: [rod()],
      play: act("fishingCastAndReel", {
      type: "reel", rod: "rod", hand: "right", ready: READY, at: 0, reach: 0.7, settle: 0.2, withdraw: 0.5,
      legs: [
        { name: "half", degrees: 180, seconds: 0.4 }, { name: "wound", degrees: 540, seconds: 1 },
        { name: "twitched", grip: RAISED, seconds: 0.25 }, { name: "eased", grip: READY, seconds: 0.4 }, { name: "rewound", degrees: 720, seconds: 1.2 },
      ],
    }),
  });
}

function fight(): MotionFixture {
  return work({
      props: [rod()],
      play: act("fishingCastAndReel", {
      type: "fightFish", rod: "rod", hand: "right", ready: READY, at: 0, reach: 0.7, settle: 0.2, withdraw: 0.6,
      brace: { lean: 12, knees: 30 }, raised: RAISED, lowered: READY, pumps: 3, seconds: { raise: 1.1, lower: 0.6 }, degrees: 540,
    }),
  });
}
