import { AutoMovieArchetypeDog, AutoMovieArchetypePetBowl } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionPerformance } from "@automovie/interface";
import type { AutoMovieMotionHumanAnimalCare as Care } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

type Prop = IAutoMovieMotionPerformance.IProp;

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, UP, X, at, bench, chair, facing, fixture, loose, sit, work, world } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/animalCareFixtures.ts", line: 1, column: 1,
};

/** A bowl is filled from a bag and from a sack and set on the floor, and a dog is stroked and scratched. */
export function animalCareFixtures(): readonly MotionFixture[] {
  const kneeling = act("kneel", { kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hands: 0.5, hold: 0.3, rise: false, posture: "entered" });
  return [
    poured(),
    scooped(),
    work({ props: [dog(0, 0.42)], play: petting({ type: "stoop" }) }),
    work({ props: [dog(0, 0.5)], play: petting({ type: "crouch", knees: 80, pitch: 25 }) }),
    work({ props: [dog(0, 0.62)], before: [kneeling], play: petting({ type: "kneel" }) }),
    work({ props: [chair(), dog(0, 0.62)], before: [sit("chair")], play: petting({ type: "seated" }) }),
    work({
      props: [dog(0.2, 0.62)], before: [kneeling],
      play: act("feedAndPetCompanion", {
        type: "scratch", hand: "right", posture: { type: "kneel" }, spot: { from: spot(0.02), to: spot(0.045) },
        repeat: { count: 6, cycle: 0.3 }, reach: 0.8, withdraw: 0.8,
      }),
    }),
  ];
}

/** The bowl with its rim's grip toward the performer. */
function bowl(x: number): Prop {
  return loose("bowl", AutoMovieArchetypePetBowl.create({
    location: LOCATION, id: "bowl", kind: "bowl", ...AutoMovieArchetypePetBowl.REFERENCE.bowl,
  }), at(x, TOP, 0.5, 180));
}

/** From the bench over the edge and down beside the right foot, level all the way. */
const SERVED = {
  bowl: "bowl", hand: "right", floor: { type: "rest", on: world(-0.32, 0, 0.22, 180) }, bend: { knees: 110, pitch: 35 },
  carry: [
    { name: "lifted", bowl: world(0, TOP + 0.12, 0.42, 180), seconds: 0.6 },
    { name: "aside", bowl: world(-0.32, 0.7, 0.24, 180), seconds: 0.7 },
  ],
  seconds: { reach: 0.6, lower: 1.1, rise: 1 },
} as const satisfies Omit<Care.IFeed, "type" | "food">;

function poured(): MotionFixture {
  const beside = at(0.28, TOP, 0.52);
  return work({
    props: [bench(), bowl(0), loose("bag", AutoMovieArchetypePetBowl.create({
      location: LOCATION, id: "bag", kind: "foodBag", ...AutoMovieArchetypePetBowl.REFERENCE.foodBag,
    }), beside)],
    play: act("feedAndPetCompanion", {
      type: "feed", ...SERVED,
      food: {
        type: "bag", bag: "bag", hand: "left", reach: 0.7, way: 0.8, withdraw: 0.4, rest: { type: "rest", on: { type: "world", transform: beside } },
        pour: { gap: 0.12, tilt: 105, way: 0.8, tip: 0.6, flow: 1.4 },
      },
    }),
  });
}

function scooped(): MotionFixture {
  const { create, REFERENCE } = AutoMovieArchetypePetBowl;
  /** The scoop's handle runs from the cup to the performer. */
  const back = { x: 0, y: 0, z: -1 } as const;
  const over = facing(0.12, TOP + 0.2, 0.5, UP, back);
  return work({
    props: [
      bench(), bowl(0.16),
      // An open sack, wide enough for the cup and full to near its edge.
      fixture("sack", create({
        location: LOCATION, id: "sack", kind: "foodBag", bagWidth: 0.26, bagDepth: 0.2, bagHeight: 0.38, wallThickness: 0.001, fill: 0.34, mass: 6,
      }), at(-0.25, TOP, 0.62)),
      loose("scoop", create({ location: LOCATION, id: "scoop", kind: "foodScoop", ...REFERENCE.foodScoop }), at(0.02, TOP, 0.6, 180)),
    ],
    play: act("feedAndPetCompanion", {
      type: "feed", ...SERVED,
      food: {
        type: "scoop", scoop: "scoop", hand: "right", reach: 0.7, way: 0.8, withdraw: 0.4,
        rest: { type: "rest", on: world(0.02, TOP, 0.6, 180) },
        strokes: [
          { name: "above", cup: facing(-0.25, TOP + 0.44, 0.58, { x: 0, y: 0.3, z: 0.95 }, { x: 0, y: 0.95, z: -0.3 }), seconds: 0.8 },
          { name: "sunk", cup: facing(-0.25, TOP + 0.31, 0.62, { x: 0, y: 0.6, z: 0.8 }, { x: 0, y: 0.8, z: -0.6 }), seconds: 0.4 },
          { name: "loaded", cup: facing(-0.25, TOP + 0.48, 0.58, UP, back), seconds: 0.6 },
          { name: "over", cup: over, seconds: 0.8 },
          { name: "tipped", cup: facing(0.12, TOP + 0.2, 0.5, { x: 1, y: -0.5, z: 0 }, back), seconds: 0.5, hold: 0.5 },
          { name: "emptied", cup: over, seconds: 0.4 },
        ],
      },
    }),
  });
}

/** A husky that stands across before the performer, its head to their right. */
function dog(x: number, z: number): Prop {
  return fixture("dog", AutoMovieArchetypeDog.create({
    location: LOCATION, id: "dog", cohort: "pet", tempo: 0, mass: AutoMovieArchetypeDog.REFERENCE.mass,
  }), at(x, 0, z, -90));
}

/** Three strokes along that dog's back, from the withers to the loin, the fingers across it. */
function petting(posture: Care.IPosture): SceneBuild.Action {
  return act("feedAndPetCompanion", {
    type: "pet", hand: "right", posture, strokes: 3, reach: 0.9, withdraw: 0.9, pace: { along: 1.1, over: 0.6 },
    coat: {
      frame: { type: "proportional", of: { type: "root", entity: "dog" }, facing: { y: UP, z: X } },
      along: [{ x: -0.22, y: 0.57, z: 0 }, { x: 0, y: 0.562, z: 0 }, { x: 0.22, y: 0.555, z: 0 }],
      over: [{ x: 0.16, y: 0.65, z: 0 }, { x: -0.16, y: 0.66, z: 0 }],
    },
  });
}

/** Metres behind the root of the ear on the performer's side. */
function spot(behind: number): Care.IScratch["spot"]["from"] {
  return {
    type: "proportional", of: { type: "link", entity: "dog", link: "rightEar" }, axes: "world", x: { metres: behind },
    facing: { y: { x: 0, y: 1, z: -0.4 }, z: AHEAD },
  };
}
