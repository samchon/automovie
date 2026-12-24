import { AutoMovieArchetypeCleaning, AutoMovieArchetypeDrinkware, AutoMovieArchetypeFood } from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanFaceAct } from "../../../primitives/human/authoring/face/AutoMovieMotionHumanFaceAct";
import { AutoMovieMotionHumanDining as Dining } from "../../../templates/everyday/household/AutoMovieMotionHumanDining";
import { AutoMovieMotionHumanKitchen as Kitchen } from "../../../templates/everyday/household/AutoMovieMotionHumanKitchen";
import { socialActCase } from "../internal/socialActCase";
import { actingAt, actingBends, actingDuring, actingEvent, actingOrder, actingRests, actingShows } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";
import { AHEAD, BENCH, goesTo, gripsOn, owns, region, siteAt, TOP, touches, UP, workCase, X } from "./workCase";

const { at, inHand, loose } = socialActCase;

/** A hot drink is cooled and sipped, and a bite is taken, chewed and wiped away. */
export function diningFeatures(): readonly IMotionFeatureCase[] {
  return [sip(false), sip(true), eat()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;

/** How strongly the sip is swallowed, from 0 to 1. */
const SWALLOW = 0.8;

/** A mug on a counter or in the hand; the lip that is drunk from is toward the performer. */
function sip(cradled: boolean): IMotionFeatureCase {
  const mug = AutoMovieArchetypeDrinkware.create({ location: LOCATION, id: "mug", kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 }, 1);
  const stand = at(-0.14, TOP, 0.44, 180);
  const lip = siteAt("mug", "lip");
  /** The middle of the mug is its radius ahead of the lip while it is upright, and swings on under it as it tilts. */
  const upright = (during: IMotionFeatureCase.Span): IMotionFeaturePromise => ({
    type: "past", point: siteAt("mug", "body"), of: lip, along: AHEAD, during, minimum: 0.0415, maximum: 0.0475,
  });
  const near = { below: 0.05, before: 0.05 } as const;
  return workCase({
    name: cradled ? "dining-sip-cradled" : "dining-sip-hot-drink",
    props: [BENCH, loose("mug", mug, stand)],
    play: Dining.sipHotDrinkAndBlow({
      cup: "mug", hand: "right", grip: "handle", near, gap: 0.004, sipDegrees: 18,
      ...(cradled
        // The side of the mug away from its handle.
        ? { cradle: { type: "proportional", of: { type: "site", entity: "mug", site: "body" }, axes: "heading", x: { metres: 0.0445 }, facing: { y: X, z: UP } } }
        : { rest: { type: "rest", on: { type: "world", transform: stand } } }),
      blow: { face: Kitchen.BLOW, seconds: 1.2 }, swallow: SWALLOW, body: { angles: { neck: [6, 0, 0] } },
      pace: { reach: 0.8, raise: 1, near: 0.5, tilt: 0.4, sip: 0.8, pause: 0.6, lower: 0.9, withdraw: 0.5 },
    }),
    promises: [
      actingOrder("cupTaken", "cooling", "coolingLeft", "atLips", "sipped", "sippedLeft", "righted", "rightedLeft"),
      { type: "apart", a: lip, b: region("mouth"), during: actingDuring("cooling", "coolingLeft"), minimum: 0.05, maximum: 0.1 },
      { type: "apart", a: lip, b: region("mouth"), during: actingAt("atLips", "sipped", "sippedLeft"), maximum: 0.015 },
      actingShows("mouthPucker", "cooling", 0.6), actingRests("mouthPucker", "atLips"),
      // Level until it is at the lips, then the near side of the rim goes down.
      upright(actingDuring("cupTaken", "atLips")), upright(actingAt("righted")),
      { type: "past", point: siteAt("mug", "body"), of: lip, along: AHEAD, during: actingAt("sipped", "sippedLeft"), minimum: 0.0525 },
      goesTo("mug", "lip", "sippedLeft", "righted", DOWN, 0.03),
      { type: "last", from: actingEvent("righted"), to: actingEvent("rightedLeft"), minimum: 0.4 },
      // The head nods as it swallows and comes up again.
      actingBends("head", "flexion", "swallowing", SWALLOW * AutoMovieMotionHumanFaceAct.ORAL_HABIT_GULP_HEAD_DIP, "righted"),
      actingBends("head", "flexion", "rightedLeft", 0, "righted"),
      ...(cradled ? [
        touches("left", "mug", true, actingDuring("cooling", "rightedLeft")), owns("mug", actingDuring("cupTaken", "end")),
      ] : [
        gripsOn("right", "mug", "handle", "cupTaken", "cupPlaced"), touches("right", "mug", false, actingAt("end")),
        { type: "travel", point: lip, from: actingEvent("start"), to: actingEvent("end"), maximum: 0.002 },
      ] satisfies readonly IMotionFeaturePromise[]),
    ],
  });
}

function eat(): IMotionFeatureCase {
  const chicken = AutoMovieArchetypeFood.create({ location: LOCATION, id: "drumstick", kind: "drumstick", length: 0.12, diameter: 0.045 }, 1);
  const cloth = AutoMovieArchetypeCleaning.create({ location: LOCATION, id: "napkin", kind: "cloth", width: 0.16, length: 0.16 }, 1);
  const lay = at(0.24, TOP, 0.46);
  /** The meat toward the performer, before the mouth or below it. */
  const mouth = (before: number, below: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", y: { metres: -below }, z: { metres: before }, facing: { y: { x: 0, y: 0, z: -1 }, z: DOWN },
  });
  const corner = (x: number): IAutoMovieMotionFrameTarget => ({
    type: "proportional", of: { type: "site", site: "mouth" }, axes: "heading", x: { metres: x }, facing: { y: AHEAD, z: UP },
  });
  const bite = siteAt("drumstick", "bite");
  const rounds = [1, 2, 3] as const;
  return workCase({
    name: "dining-eat-and-chew",
    props: [BENCH, inHand("drumstick", chicken, "right", "grip"), loose("napkin", cloth, lay)],
    play: Dining.eatAndChewBite({
      foodOrUtensil: "drumstick", hand: "right", biteSite: "bite", mouth: Dining.BITE.open, body: { angles: { neck: [8, 0, 0], head: [6, 0, 0] } },
      places: { near: mouth(0.05, 0.01), atMouth: mouth(0.004, 0), lowered: mouth(0.16, 0.24) },
      chew: { face: Dining.BITE.chew, count: rounds.length, pace: { open: 0.25, close: 0.3 } },
      dab: {
        napkin: "napkin", grip: "grip", face: "face", from: corner(0.02), to: corner(-0.02), count: 1,
        rest: { type: "rest", on: { type: "world", transform: lay } }, pace: { reach: 0.8, raise: 0.9, dab: 0.8, lower: 0.9, withdraw: 0.5 },
      },
      pace: { raise: 0.9, near: 0.4, bite: 0.5, lower: 0.7, withdraw: 0.6 },
    }),
    promises: [
      actingOrder(
        "offered", "bitten", "bittenLeft", "lowered", "opened1", "chewed1", "opened2", "chewed2", "opened3", "loweredLeft", "eaten", "napkinTaken", "dabbing", "dabbingLeft",
        "napkinPlaced",
      ),
      owns("drumstick", actingDuring("start", "end")), actingShows("jawOpen", "offered", 0.4), actingShows("jawOpen", "bitten", 0.4),
      { type: "apart", a: bite, b: region("mouth"), during: actingAt("offered"), minimum: 0.03 },
      { type: "apart", a: bite, b: region("mouth"), during: actingAt("bitten", "bittenLeft"), maximum: 0.015 },
      { type: "past", point: region("mouth"), of: bite, along: UP, during: actingAt("lowered", "loweredLeft"), minimum: 0.18 },
      ...rounds.map((round) => actingShows("jawOpen", `opened${round}`, 0.12)),
      ...["lowered", "chewed1", "chewed2", "loweredLeft"].map((event) => actingRests("jawOpen", event)),
      gripsOn("left", "napkin", "grip", "napkinTaken", "napkinPlaced"),
      { type: "apart", a: siteAt("napkin", "face"), b: region("mouth"), during: actingAt("dabbing", "dabbingLeft"), maximum: 0.03 },
      { type: "travel", point: siteAt("napkin", "face"), from: actingEvent("start"), to: actingEvent("end"), maximum: 0.002 },
      touches("left", "napkin", false, actingAt("end")),
    ],
  });
}

const LOCATION = here();
