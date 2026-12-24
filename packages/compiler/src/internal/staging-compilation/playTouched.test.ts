import type { IAutoMovieStagedMotion, IAutoMovieStaging, IAutoMovieStagingStatement } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playFirstLeg } from "../test/playFirstLeg";
import { playInLegs } from "../test/playInLegs";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

const HALF: number = 0.1;
/** Metres along the way of the cart at which the block floats. */
const AT: number = 2;
const TOLERANCE: number = 2 * TRIAL_SETTING.tolerance.distance;

/** The cart comes to the block, which sticks to it when they meet. Nothing has weight. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive([
    { type: "meeting", id: "meets", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")), a: { bodies: ["cart"] }, b: { bodies: ["block"] }, law: { type: "stick" } },
    ...statements,
  ]);
  const rig = createBlockRig({ id: "block", half: { x: HALF, y: HALF, z: HALF }, mass: 2, sites: [] });
  return {
    ...drive,
    gravity: { x: 0, y: 0, z: 0 },
    bodies: [
      ...drive.bodies.filter(({ id }) => id !== "crate"),
      placeBody("block", rig, { place: { position: { x: 0, y: 0, z: AT }, rotation: TRIAL_ORIGIN.rotation } }),
    ],
  };
};

/** The cart stands a metre beside the block when it would have come to it. */
const EVADES: IAutoMovieStagingStatement = goalOnPlace("evades", atMoment("half"), onBody("cart"), { x: 1, y: 0, z: AT });

/** The box goes to where the block is without a statement. */
const follows = (id: string, at: Parameters<typeof goalOnPlace>[1], without: string): IAutoMovieStagingStatement => {
  const goal = goalOnPlace(id, at, onBody("box"), { x: 0, y: 0, z: 0 });
  return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: { type: "base", frame: onBody("block"), without: [without] } } } : goal;
};

/** Metres along the way of the cart at which each body is. */
const placesAt = (motion: IAutoMovieStagedMotion, second: number): Readonly<Record<"cart" | "box" | "block", number>> => {
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(reader.success);
  const [cart, box, block] = reader.value.read({ second }).bodies.map((body) => (body.type === "present" ? body.frames[2]! : Number.NaN));
  return { cart: cart!, box: box!, block: block! };
};

describe("The touches of a movement without some statements", (): void => {
  test("what the played movement brings together stays apart where nothing brings it", (): void => {
    const { motion } = playFirstLeg(stage([follows("reaches", atMoment("end"), "drives")]));
    const { box, block } = placesAt(motion, 4);
    near(block, 4 + 2 * HALF, TOLERANCE, "the block that the cart carries along");
    near(box, AT, TOLERANCE, "the block where nobody drives");
  });

  test("what the played movement keeps apart touches where nothing keeps it apart", (): void => {
    const { motion } = playFirstLeg(stage([EVADES, follows("reaches", atMoment("end"), "evades")]));
    const { box, block } = placesAt(motion, 4);
    near(block, AT, TOLERANCE, "the block that the cart has passed");
    near(box, 4 + 2 * HALF, TOLERANCE, "the block that would be carried along");
  });

  test("a touch before an event holds behind it, whether or not somebody has asked for that movement before", (): void => {
    const gone: IAutoMovieStagingStatement = {
      type: "instant", id: "gone", location: TRIAL_LOCATION,
      at: { type: "event", that: { type: "within", within: { least: 3 }, measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } } } },
    };
    for (const early of [[], [follows("early", atMoment("half"), "evades")]]) {
      const { motion, legs } = playInLegs(stage([EVADES, gone, ...early, follows("reaches", atMoment("gone", 1), "evades")]));
      assert.equal(legs.length, 2);
      const { cart, box, block } = placesAt(motion, legs[1]!.second + 1);
      near(block, AT, TOLERANCE, "the block that the cart has passed");
      near(box, cart + 2 * HALF, TOLERANCE, "the block that would be carried along");
    }
  });
});
