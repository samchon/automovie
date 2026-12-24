import {
  AutoMovieArchetypeFood, AutoMovieArchetypeFoodPortion, AutoMovieArchetypeFryingPan, AutoMovieArchetypeKitchenUtensil,
  AutoMovieArchetypeSpoon, AutoMovieArchetypeTableKnife, AutoMovieArchetypeTableware,
} from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanKitchen as Kitchen } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { TOP, UP, at, bench, facing, inHand, loose, siteOf, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/kitchenFixtures.ts", line: 1, column: 1,
};

/** Food is cut, peeled, grated, kneaded, rolled, stirred, swirled, tossed, tasted and plated at a counter. */
export function kitchenFixtures(): readonly MotionFixture[] {
  return [
    ...(["rockDice", "pushCut", "mince"] as const).map(dice), peel(), grate(), knead(), roll(), stir(), swirl(), flip(), taste(), plate(),
  ];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;
const RIGHT = { x: -1, y: 0, z: 0 } as const;

const { REFERENCE, create } = AutoMovieArchetypeKitchenUtensil;

function dice(style: "rockDice" | "pushCut" | "mince"): MotionFixture {
  const start = { x: -0.05, z: 0.5 } as const;
  return work({
      props: [bench(), inHand("knife", AutoMovieArchetypeTableKnife.create({ location: LOCATION, id: "knife", model: "eichenlaub", gripDiameter: 0.0095 }, 1), "right", "grip")],
      play: act(style, {
      hand: "right", knife: "knife", at: world(start.x, TOP, start.z), cuts: 5, feed: 0.04,
      claw: { place: { x: 0.03, y: 0.02, z: 0 }, fingers: { x: -0.5, y: -0.866, z: 0 }, palm: { x: 0.866, y: -0.5, z: 0 } },
      body: { gaze: { target: world(start.x, TOP, start.z), recruit: "head" } },
      pace: { approach: 0.8, cut: 0.4, withdraw: 0.6 },
    }),
  });
}

function apple() {
  return AutoMovieArchetypeFood.create({ location: LOCATION, id: "apple", kind: "apple", model: "medium" }, 1);
}

function peel(): MotionFixture {
  const seconds: number = 1.8;
  return work({
      props: [
      inHand("peeler", create({ location: LOCATION, id: "peeler", kind: "peeler", ...REFERENCE.peeler }, 1), "right", "grip"),
      inHand("apple", apple(), "left", "grip"),
    ],
      play: act("peelAndGrate", {
      mode: "peel", hand: "right", tool: "peeler", food: "apple", foodSite: "bite", held: facing(0.04, 1.08, 0.34, RIGHT, DOWN),
      scrape: {
        on: siteOf("apple", "bite"), strokes: 3, seconds,
        points: [{ x: 0, y: -0.005, z: -0.02 }, { x: 0, y: 0, z: 0 }, { x: 0, y: -0.005, z: 0.02 }, { x: 0, y: 0.02, z: 0.02 }, { x: 0, y: 0.02, z: -0.02 }],
      },
      turns: { count: 2, site: "grip", seconds: 0.5 }, pace: { approach: 0.8, withdraw: 0.6 },
    }),
  });
}

function grate(): MotionFixture {
  return work({
      props: [
      bench(), loose("grater", create({ location: LOCATION, id: "grater", kind: "grater", ...REFERENCE.grater }, 1), at(0.02, TOP, 0.5, -90)),
      inHand("apple", apple(), "right", "grip"),
    ],
      play: act("peelAndGrate", {
      mode: "grate", hand: "right", tool: "grater", food: "apple", foodSite: "bite",
      scrape: { on: siteOf("grater", "grateFace"), points: [{ x: 0, y: 0, z: -0.05 }, { x: 0, y: 0, z: 0.05 }], strokes: 4, seconds: 2.4 },
      pace: { approach: 0.8, withdraw: 0.6 },
    }),
  });
}

function knead(): MotionFixture {
  const both = (y: number, z: number, spread: number): Record<"left" | "right", IAutoMovieMotionFrameTarget> => ({
    left: world(spread, TOP + y, z), right: world(-spread, TOP + y, z),
  });
  return work({
      props: [bench()],
      play: act("kneadAndRollDough", {
      mode: "knead", steps: { pushed: both(0.03, 0.55, 0.05), folded: both(0.06, 0.41, 0.05), turned: both(0.06, 0.42, 0.09) },
      rounds: 2, leanDegrees: 25, pace: { push: 0.5, fold: 0.4, turn: 0.4, withdraw: 0.6 },
    }),
  });
}

function roll(): MotionFixture {
  return work({
      props: [bench(), loose("pin", create({ location: LOCATION, id: "pin", kind: "rollingPin", ...REFERENCE.rollingPin }, 1), at(0, TOP, 0.46))],
      play: act("kneadAndRollDough", {
      mode: "roll", pin: "pin", on: world(0, TOP, 0.46), taken: at(0, 0, 0), far: at(0, 0, 0.14), near: at(0, 0, -0.04), rounds: 2, leanDegrees: 15,
      pace: { reach: 0.8, out: 0.6, in: 0.5 },
    }),
  });
}

function pan(frame: ReturnType<typeof at>) {
  return loose("pan", AutoMovieArchetypeFryingPan.create({ location: LOCATION, id: "pan", ...AutoMovieArchetypeFryingPan.REFERENCE }, 1), frame);
}

function stir(): MotionFixture {
  const middle = { x: -0.02, y: TOP + 0.015, z: 0.66 } as const;
  return work({
    // The handle of the pan points to the left hand.
      props: [bench(), pan(at(middle.x, TOP, middle.z, 135)), inHand("spatula", create({ location: LOCATION, id: "spatula", kind: "spatula", ...REFERENCE.spatula }, 1), "right", "grip")],
      play: act("sauteAndFlipPan", {
      mode: "stir", hand: "right", utensil: "spatula", tip: "workingFace", attitude: { forward: { x: 0, y: -0.7, z: 0.714 }, up: { x: 0, y: 0.714, z: 0.7 } },
      round: { about: world(middle.x, TOP + 0.05, middle.z), radius: 0.04, turns: 3, seconds: 2.4 }, vessel: "pan", handle: "handle",
      pace: { approach: 0.8, withdraw: 0.6 },
    }),
  });
}

/** A pan on the counter, its handle to the performer. */
const HOB = at(-0.1, TOP, 0.68, 180);
const ON_HOB = world(-0.1, TOP + AutoMovieArchetypeFryingPan.REFERENCE.wallThickness, 0.68, 180);

function swirl(): MotionFixture {
  return work({
      props: [bench(), pan(HOB)],
      play: act("sauteAndFlipPan", {
      mode: "swirl", hand: "right", pan: "pan", round: { about: world(-0.1, TOP + 0.05, 0.64, 180), radius: 0.04, turns: 2, seconds: 2 },
      rest: { type: "rest", on: { type: "world", transform: HOB } }, pace: { reach: 0.8, way: 0.6, withdraw: 0.5 },
    }),
  });
}

function flip(): MotionFixture {
  return work({
      props: [bench(), pan(HOB)],
      play: act("flipPan", {
      hand: "right", pan: "pan", stove: ON_HOB, tosses: 2,
      rest: { type: "rest", on: { type: "world", transform: HOB } }, pace: { reach: 0.8, way: 0.6, withdraw: 0.5 },
    }),
  });
}

function taste(): MotionFixture {
  /** The bowl up and the handle out to the right hand. */
  const hand = { x: -0.8, y: 0, z: 0.6 } as const;
  const lips = (before: number, below: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -below }, z: { metres: before }, facing: { y: UP, z: hand },
  });
  return work({
      props: [
      bench(), pan(at(-0.1, TOP, 0.7)),
      inHand("spoon", AutoMovieArchetypeSpoon.create({ location: LOCATION, id: "spoon", length: 0.15, bowl: 0.04, gripDiameter: 0.0095, mass: 0.04 }), "right", "grip"),
    ],
      play: act("tasteAndPlate", {
      mode: "taste", hand: "right", utensil: "spoon", bowl: "face",
      places: {
        dipped: facing(-0.1, TOP + 0.02, 0.62, UP, { x: -0.35, y: 0.6, z: -0.72 }), raised: facing(-0.04, 1.25, 0.36, UP, hand),
        cooled: lips(0.08, 0.02), tasted: lips(0.012, 0), judged: facing(-0.08, 1.2, 0.36, UP, hand),
      },
      catch: { upMetres: -0.09, fingers: { x: -1, y: 0, z: 0 }, palm: UP }, blow: { face: Kitchen.BLOW, seconds: 0.9 },
      verdict: { seconds: 0.6, angles: { head: [12, 0, 0] } }, pace: { dip: 0.8, raise: 0.8, near: 0.5, sip: 0.5, lower: 0.6, withdraw: 0.6 },
    }),
  });
}

function plate(): MotionFixture {
  const spot = { x: -0.02, z: 0.54 } as const;
  /** The blade ahead and to the left, over the plate by some metres. */
  const over = (y: number, back: number = 0): IAutoMovieMotionFrameTarget => facing(spot.x - back, TOP + y, spot.z - back, UP, { x: 0.6, y: 0, z: 0.8 });
  const dish = AutoMovieArchetypeTableware.create({ location: LOCATION, id: "plate", kind: "plate", model: "dinnerPlate" }, 1);
  return work({
      props: [
      bench(), loose("plate", dish, at(spot.x, TOP, spot.z)),
      inHand("spatula", create({ location: LOCATION, id: "spatula", kind: "spatula", ...REFERENCE.spatula }, 1), "right", "grip"),
      {
        ...loose("piece", AutoMovieArchetypeFoodPortion.create({ location: LOCATION, id: "piece", kind: "piece" }), at(0, 0, 0)),
        mounted: { prop: "spatula", point: "workingFace", offset: at(0, 0, 0) },
      },
    ],
      play: act("tasteAndPlate", {
      mode: "plate", hand: "right", utensil: "spatula", bowl: "workingFace", food: "piece", plate: { prop: "plate", site: "top" },
      places: { over: over(0.14), laid: over(0.03), cleared: over(0.14, 0.12) },
      garnish: {
        at: { from: { frame: siteOf("plate", "top") }, outMetres: 0.02, upMetres: 0.15, fingers: { x: -0.4, y: -0.9, z: 0.17 }, palm: { x: -0.9, y: 0.4, z: 0 } },
        to: { from: { frame: siteOf("plate", "top") }, outMetres: -0.02, upMetres: 0.15, fingers: { x: -0.4, y: -0.9, z: 0.17 }, palm: { x: -0.9, y: 0.4, z: 0 } },
        count: 3, pace: { reach: 0.8, cycle: 0.5 },
      },
      pace: { over: 0.9, lay: 0.6, clear: 0.5, withdraw: 0.6 },
    }),
  });
}
