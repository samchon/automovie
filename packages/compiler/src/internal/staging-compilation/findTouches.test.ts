import type { IAutoMovieStagedMotion, IAutoMovieStagingMeetingLaw } from "@automovie/interface";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { playFirstLeg } from "../test/playFirstLeg";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";

const HALF: number = 0.1;
const SPEED: number = 2;
/** The hand sets off a metre before the block, so its face reaches that of the block after 0.8 m. */
const HIT: number = (1 - 2 * HALF) / SPEED;

/**
 * Play a hand of 2 kg that comes along X at 2 m/s and a block of 2 kg that stands in its way, both
 * without weight. No statement says that or when they meet.
 */
function blow(law: IAutoMovieStagingMeetingLaw): { readonly motion: IAutoMovieStagedMotion; readonly at: (second: number) => readonly [hand: number, block: number] } {
  const rigOf = (id: string) => createBlockRig({ id, half: { x: HALF, y: HALF, z: HALF }, mass: 2, sites: [] });
  const { motion } = playFirstLeg({
    ...TRIAL_SETTING, id: "crossing", gravity: { x: 0, y: 0, z: 0 }, end: { ...atMoment("begin"), offset: 1 },
    bodies: [
      placeBody("hand", rigOf("hand"), { place: { ...TRIAL_ORIGIN, position: { x: -1, y: 0, z: 0 } }, velocity: { linear: { x: SPEED, y: 0, z: 0 } } }),
      placeBody("block", rigOf("block")),
    ],
    statements: [
      momentAt("begin", 0),
      { type: "meeting", id: "meets", location: TRIAL_LOCATION, during: spanOf(atMoment("begin")), a: { bodies: ["hand"] }, b: { bodies: ["block"] }, law },
    ],
  });
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(reader.success);
  return {
    motion,
    at: (second) => reader.value.read({ second }).bodies.map((body) => (body.type === "present" ? body.frames[0]! : Number.NaN)) as [number, number],
  };
}

describe("Bodies that meet without a statement of when", (): void => {
  test("two that stick go on together with their common momentum", (): void => {
    const { motion, at } = blow({ type: "stick" });
    assert.deepEqual(motion.relations.map(({ statement: { path } }) => path), [["meets", "touch-0"]]);
    const [relation] = motion.relations;
    near(relation!.interval.start, HIT, 2 * TRIAL_SETTING.tolerance.time, "the second of the touch");
    for (const second of [0.5, 0.75, 1]) {
      const [hand, block] = at(second);
      near(block - hand, 2 * HALF, TRIAL_SETTING.tolerance.distance, `the distance at ${second} s`);
      near(block, (SPEED / 2) * (second - HIT), 2 * TRIAL_SETTING.tolerance.distance, `the way of the block at ${second} s`);
    }
  });

  test("two solid ones exchange their speeds when nothing is lost", (): void => {
    const { motion, at } = blow({ type: "solid", rebound: 1, friction: 0 });
    assert.equal(motion.relations.length, 0);
    const [hit, ...others] = motion.events.filter(({ kind }) => kind === "impact");
    assert.equal(others.length, 0);
    near(hit!.second, HIT, 2 * TRIAL_SETTING.tolerance.time, "the second of the impact");
    const push = AutoMovieGeometryVector3.length(hit!.impulse!);
    near(push, 2 * SPEED, 0.01 * push, "the push");
    const [hand, block] = at(1);
    near(hand, -2 * HALF, 2 * TRIAL_SETTING.tolerance.distance, "the hand stands");
    near(block, SPEED * (1 - HIT), 2 * TRIAL_SETTING.tolerance.distance, "the block goes on");
  });

  test("two that may pass each other do not touch", (): void => {
    const { motion, at } = blow({ type: "pass" });
    assert.equal(motion.events.filter(({ kind }) => kind === "impact").length, 0);
    near(at(1)[0], SPEED - 1, TRIAL_SETTING.tolerance.distance, "the hand goes on");
  });
});
