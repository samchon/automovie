import { AutoMovieArchetypeCleaning, AutoMovieArchetypeDrinkware, AutoMovieArchetypeFood } from "@automovie/archetypes";
import type { IAutoMovieCompilerLocation, IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanDining as Dining, AutoMovieMotionHumanKitchen as Kitchen } from "@automovie/motions";

import { SceneBuild } from "../../../scenes/data/SceneBuild";
import { MotionFixture } from "./MotionFixture";

const { act }: typeof SceneBuild = SceneBuild;
const { AHEAD, TOP, UP, X, at, bench, inHand, loose, work } = MotionFixture;

const LOCATION: IAutoMovieCompilerLocation = {
  file: "gallery/src/motions/package/fixtures/diningFixtures.ts", line: 1, column: 1,
};

/** A hot drink is cooled and sipped, and a bite is taken, chewed and wiped away. */
export function diningFixtures(): readonly MotionFixture[] {
  return [sip(false), sip(true), eat()];
}

const DOWN = { x: 0, y: -1, z: 0 } as const;

/** A mug on a counter or in the hand; the lip that is drunk from is toward the performer. */
function sip(cradled: boolean): MotionFixture {
  const mug = AutoMovieArchetypeDrinkware.create({ location: LOCATION, id: "mug", kind: "mug", wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 }, 1);
  const stand = at(-0.14, TOP, 0.44, 180);
  const near = { below: 0.05, before: 0.05 } as const;
  return work({
      props: [bench(), loose("mug", mug, stand)],
      play: act("sipHotDrinkAndBlow", {
      cup: "mug", hand: "right", grip: "handle", near, gap: 0.004, sipDegrees: 18,
      ...(cradled
        // The side of the mug away from its handle.
        ? { cradle: { type: "proportional", of: { type: "site", entity: "mug", site: "body" }, axes: "heading", x: { metres: 0.0445 }, facing: { y: X, z: UP } } }
        : { rest: { type: "rest", on: { type: "world", transform: stand } } }),
      blow: { face: Kitchen.BLOW, seconds: 1.2 }, swallow: 0.8, body: { angles: { neck: [6, 0, 0] } },
      pace: { reach: 0.8, raise: 1, near: 0.5, tilt: 0.4, sip: 0.8, pause: 0.6, lower: 0.9, withdraw: 0.5 },
    }),
  });
}

function eat(): MotionFixture {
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
  const rounds = [1, 2, 3] as const;
  return work({
      props: [bench(), inHand("drumstick", chicken, "right", "grip"), loose("napkin", cloth, lay)],
      play: act("eatAndChewBite", {
      foodOrUtensil: "drumstick", hand: "right", biteSite: "bite", mouth: Dining.BITE.open, body: { angles: { neck: [8, 0, 0], head: [6, 0, 0] } },
      places: { near: mouth(0.05, 0.01), atMouth: mouth(0.004, 0), lowered: mouth(0.16, 0.24) },
      chew: { face: Dining.BITE.chew, count: rounds.length, pace: { open: 0.25, close: 0.3 } },
      dab: {
        napkin: "napkin", grip: "grip", face: "face", from: corner(0.02), to: corner(-0.02), count: 1,
        rest: { type: "rest", on: { type: "world", transform: lay } }, pace: { reach: 0.8, raise: 0.9, dab: 0.8, lower: 0.9, withdraw: 0.5 },
      },
      pace: { raise: 0.9, near: 0.4, bite: 0.5, lower: 0.7, withdraw: 0.6 },
    }),
  });
}
