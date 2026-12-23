import { AutoMovieArchetypeDog, AutoMovieArchetypePetBowl, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanAnimalCare as Care } from "../../../templates/everyday/tasks/AutoMovieMotionHumanAnimalCare";
import { AutoMovieMotionHumanEveryday as Everyday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingDuring, actingEvent, actingOrder, actingReturns } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, facing, goesTo, gripsOn, region, siteAt, still, TOP, touches, UP, workCase, X } from "./workCase";

type Prop = IAutoMovieMotionPerformance.IProp;

const { at, fixture, loose, world } = socialActCase;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/executable/cases/feature/animalCareFeatures.ts", line: 1, column: 1,
};

const DOWN = { x: 0, y: -1, z: 0 } as const;

/** A bowl is filled and set on the floor, and a dog is stroked and scratched. None has been played yet. */
export function animalCareFeatures(): readonly IMotionFeatureCase[] {
  return [pourAndServe(), scoopAndServe(), pet("stoop"), pet("crouch"), pet("kneel"), pet("seated"), scratch()];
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

/** What is asked of every bowl: level in the hand, flat on the floor and left there by a body that stands again. */
function serving(): readonly IMotionFeaturePromise[] {
  return [
    gripsOn("right", "bowl", "rimGrip", "bowlTaken", "bowlPlaced"),
    // Its rim stands 55 mm over its inner floor while it is level toward the hand.
    { type: "past", point: siteAt("bowl", "rimGrip"), of: siteAt("bowl", "inside"), along: UP, minimum: 0.047, maximum: 0.063, during: actingDuring("bowlTaken", "end") },
    goesTo("bowl", "inside", "aside", "bowlPlaced", DOWN, 0.65),
    { type: "bend", bone: "leftLowerLeg", axis: "flexion", during: actingAt("bowlPlaced"), minimum: 90 },
    still("bowl", "inside", "bowlPlaced", "end"), touches("right", "bowl", false, actingAt("end")),
    { type: "contact", part: "leftFoot", open: true, during: actingDuring("start", "end") },
    { type: "contact", part: "rightFoot", open: true, during: actingDuring("start", "end") },
    { type: "end", base: "standing" },
  ];
}

function pourAndServe(): IMotionFeatureCase {
  const beside = at(0.28, TOP, 0.52);
  return workCase({
    name: "animal-care-pour-and-serve",
    props: [BENCH, bowl(0), loose("bag", AutoMovieArchetypePetBowl.create({
      location: LOCATION, id: "bag", kind: "foodBag", ...AutoMovieArchetypePetBowl.REFERENCE.foodBag,
    }), beside)],
    play: Care.feedAndPetCompanion({
      type: "feed", ...SERVED,
      food: {
        type: "bag", bag: "bag", hand: "left", reach: 0.7, way: 0.8, withdraw: 0.4, rest: { type: "rest", on: { type: "world", transform: beside } },
        pour: { gap: 0.12, tilt: 105, way: 0.8, tip: 0.6, flow: 1.4 },
      },
    }),
    promises: [
      actingOrder("foodTaken", "foodOver", "foodPoured", "foodRighted", "foodPlaced", "bowlTaken", "lifted", "aside", "bowlPlaced"),
      gripsOn("left", "bag", "bagGrip", "foodTaken", "foodPlaced"),
      // The front edge lies over the bowl, and the food's level stands above it.
      { type: "apart", a: siteAt("bag", "mouth"), b: siteAt("bowl", "inside"), during: actingAt("foodPoured"), minimum: 0.1, maximum: 0.14 },
      { type: "past", point: siteAt("bag", "foodTop"), of: siteAt("bag", "mouth"), along: UP, minimum: 0.02, during: actingAt("foodPoured") },
      still("bag", "foodTop", "foodPlaced", "end"), still("bowl", "inside", "start", "bowlTaken"),
      ...serving(),
    ],
  });
}

function scoopAndServe(): IMotionFeatureCase {
  const { create, REFERENCE } = AutoMovieArchetypePetBowl;
  /** The scoop's handle runs from the cup to the performer. */
  const back = { x: 0, y: 0, z: -1 } as const;
  const above = facing(-0.25, TOP + 0.44, 0.58, { x: 0, y: 0.3, z: 0.95 }, { x: 0, y: 0.95, z: -0.3 });
  const sunk = facing(-0.25, TOP + 0.31, 0.62, { x: 0, y: 0.6, z: 0.8 }, { x: 0, y: 0.8, z: -0.6 });
  const loaded = facing(-0.25, TOP + 0.48, 0.58, UP, back);
  const over = facing(0.12, TOP + 0.2, 0.5, UP, back);
  const tipped = facing(0.12, TOP + 0.2, 0.5, { x: 1, y: -0.5, z: 0 }, back);
  return workCase({
    name: "animal-care-scoop-and-serve",
    props: [
      BENCH, bowl(0.16),
      // An open sack, wide enough for the cup and full to near its edge.
      fixture("sack", create({
        location: LOCATION, id: "sack", kind: "foodBag", bagWidth: 0.26, bagDepth: 0.2, bagHeight: 0.38, wallThickness: 0.001, fill: 0.34, mass: 6,
      }), at(-0.25, TOP, 0.62)),
      loose("scoop", create({ location: LOCATION, id: "scoop", kind: "foodScoop", ...REFERENCE.foodScoop }), at(0.02, TOP, 0.6, 180)),
    ],
    play: Care.feedAndPetCompanion({
      type: "feed", ...SERVED,
      food: {
        type: "scoop", scoop: "scoop", hand: "right", reach: 0.7, way: 0.8, withdraw: 0.4,
        rest: { type: "rest", on: world(0.02, TOP, 0.6, 180) },
        strokes: [
          { name: "above", cup: above, seconds: 0.8 }, { name: "sunk", cup: sunk, seconds: 0.4 }, { name: "loaded", cup: loaded, seconds: 0.6 },
          { name: "over", cup: over, seconds: 0.8 }, { name: "tipped", cup: tipped, seconds: 0.5, hold: 0.5 }, { name: "emptied", cup: over, seconds: 0.4 },
        ],
      },
    }),
    promises: [
      actingOrder("foodTaken", "above", "sunk", "loaded", "over", "tipped", "emptied", "foodPlaced", "bowlTaken", "lifted", "aside", "bowlPlaced"),
      gripsOn("right", "scoop", "grip", "foodTaken", "foodPlaced"),
      goesTo("scoop", "cup", "above", "sunk", DOWN, 0.12), goesTo("scoop", "cup", "sunk", "loaded", UP, 0.16),
      { type: "apart", a: siteAt("scoop", "cup"), b: siteAt("bowl", "inside"), during: actingAt("over", "tipped"), maximum: 0.2 },
      ...serving(),
    ],
  });
}

/** A husky that stands across before the performer, its head to their right. */
function dog(x: number, z: number): Prop {
  return fixture("dog", AutoMovieArchetypeDog.create({
    location: LOCATION, id: "dog", cohort: "pet", tempo: 0, mass: AutoMovieArchetypeDog.REFERENCE.mass,
  }), at(x, 0, z, -90));
}

/** The back of that dog from the withers to the loin. The fingers point across it, away from the performer. */
const BACK: Care.ICoat = {
  frame: { type: "proportional", of: { type: "root", entity: "dog" }, facing: { y: UP, z: X } },
  along: [{ x: -0.22, y: 0.57, z: 0 }, { x: 0, y: 0.562, z: 0 }, { x: 0.22, y: 0.555, z: 0 }],
  over: [{ x: 0.16, y: 0.65, z: 0 }, { x: -0.16, y: 0.66, z: 0 }],
};

/** How each posture is entered, and how far ahead the dog stands of it. */
const DOWN_TO: Readonly<Record<Care.IPosture["type"], {
  readonly posture: Care.IPosture; readonly z: number; readonly before?: readonly IAutoMovieMotionHumanPlay[]; readonly props?: readonly Prop[];
}>> = {
  stoop: { posture: { type: "stoop" }, z: 0.42 },
  crouch: { posture: { type: "crouch", knees: 80, pitch: 25 }, z: 0.5 },
  kneel: {
    posture: { type: "kneel" }, z: 0.62,
    before: [Everyday.kneel({ kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hold: 0.3, rise: false, posture: "entered" })],
  },
  seated: {
    posture: { type: "seated" }, z: 0.62,
    before: [Everyday.sit({ descent: 0.4, forward: 0.3, settle: 0.4, hold: 0.3, seat: { carrier: "chair", point: "seat" } })],
    props: [fixture("chair", AutoMovieArchetypeSeat.create({ location: LOCATION, id: "chair", kind: "dining", mass: 5 }, 1), at(0, 0, 0))],
  },
};

function pet(way: Care.IPosture["type"]): IMotionFeatureCase {
  const { posture, z, before, props = [] } = DOWN_TO[way];
  return workCase({
    name: `animal-care-pet-${way}`, props: [...props, dog(0, z)], ...(before === undefined ? {} : { before }),
    play: Care.feedAndPetCompanion({
      type: "pet", hand: "right", posture, coat: BACK, strokes: 3, reach: 0.9, withdraw: 0.9, pace: { along: 1.1, over: 0.6 },
    }),
    promises: [
      actingOrder("petting1", "stroked1", "petting2", "stroked2", "petting3", "stroked3"),
      ...[1, 2, 3].flatMap((i): readonly IMotionFeaturePromise[] => [
        // From the head to the tail with the palm on the coat.
        { type: "travel", point: region("palmRight"), from: actingEvent(`petting${i}`), to: actingEvent(`stroked${i}`), along: X, minimum: 0.4 },
        touches("right", "dog", true, actingDuring(`petting${i}`, `stroked${i}`)),
      ]),
      touches("right", "dog", false, actingAt("end")),
      { type: "aim", bone: "head", at: { type: "world", point: { x: -0.22, y: 0.57, z } }, during: actingAt("stroked1"), maximum: 30 },
      ...(way === "crouch" ? [{ type: "bend", bone: "leftLowerLeg", axis: "flexion", during: actingAt("petting1"), minimum: 70 } as const] : []),
    ],
  });
}

function scratch(): IMotionFeatureCase {
  const { posture, z, before } = DOWN_TO.kneel;
  /** Behind the root of the ear on the performer's side. */
  const spot = (behind: number) => ({
    type: "proportional", of: { type: "link", entity: "dog", link: "rightEar" }, axes: "world", x: { metres: behind }, facing: { y: { x: 0, y: 1, z: -0.4 }, z: AHEAD },
  } as const);
  return workCase({
    name: "animal-care-scratch-ear", props: [dog(0.2, z)], ...(before === undefined ? {} : { before }),
    play: Care.feedAndPetCompanion({
      type: "scratch", hand: "right", posture, spot: { from: spot(0.02), to: spot(0.045) }, repeat: { count: 6, cycle: 0.3 }, reach: 0.8, withdraw: 0.8,
    }),
    promises: [
      actingOrder("scratching", "scratch1", "scratch6", "scratchingEnd"),
      touches("right", "dog", true, actingDuring("scratching", "scratchingEnd")), touches("right", "dog", false, actingAt("end")),
      {
        type: "travel", point: region("middlePadRight"), from: actingEvent("scratching"), to: actingEvent("scratch1"), along: X, minimum: 0.02,
      },
      ...actingReturns(region("middlePadRight"), [1, 2, 3, 4, 5, 6].map((i) => `scratch${i}`), X, 0.02),
    ],
  });
}
