import type { IAutoMovieMotionCourseJet } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { bindEntity } from "./bindEntity";
import { prepareEntityClock } from "./prepareEntityClock";

const jet: IAutoMovieMotionCourseJet = {
  type: "jet", radius: 0.1, depth: 0.08, mass: 1, opening: 0.04, drag: 1,
  period: 2, contraction: 0.25, refill: 0.25, closing: 0.4,
  start: 1, count: 100, origin: { x: 0, y: -2, z: 0 }, direction: { x: 0, y: 2, z: 0 },
};

test("a level rigid ride accepts a zero bank limit", () => {
  const clock = prepareEntityClock({ type: "entity", course: { type: "trajectory", bank: 0,
    trajectory: { start: { x: 0, z: 0, heading: 0 }, legs: [{ kind: "straight", length: 3 }],
      cruise: 1, startSpeed: 1, endSpeed: 1 } } });
  assert.ok(clock);
  assert.equal(bindEntity(clock, null)?.root!(3).position.z, 3);
});

test("settled pulses share one stroke and expose the same displacement after seeking", () => {
  const clock = prepareEntityClock({ type: "entity", course: jet });
  assert.ok(clock);
  assert.equal(clock.instants.length, 300);
  assert.equal(clock.jet!.reversed.length, 0);
  assert.deepEqual(clock.instants.slice(0, 3), [
    { time: 1, name: "contract0" }, { time: 1.5, name: "refill0" }, { time: 2, name: "coast0" },
  ]);
  const body = bindEntity(structuredClone(clock), null)!;
  const end = body.root!(201).position.y;
  const stride = body.root!(3).position.y + 2;
  assert.ok(stride > 0 && Math.abs(end + 2 - 100 * stride) < 1e-12);
  assert.equal(body.root!(201).position.y, end);
  assert.equal(body.rate!(201)!.velocity.y, 0);
});

test("reversal preserves the incoming momentum before turning and rejects invalid ordinals", () => {
  const clock = prepareEntityClock({ type: "entity", course: { ...jet, reverseAt: 2 } });
  assert.ok(clock);
  const body = bindEntity(clock, null)!;
  let reads = 0;
  const pulses = clock.jet!.reversed;
  const last = pulses.at(-1)!;
  Object.defineProperty(pulses, 97, { get() { ++reads; return last; } });
  body.root!(200);
  assert.equal(reads, 1);
  assert.ok(body.rate!(5)!.velocity.y > 0);
  assert.ok(body.rate!(5)!.acceleration.y < 0);
  assert.ok(body.root!(201).position.y < -2);
  assert.equal(prepareEntityClock({ type: "entity", course: { ...jet, reverseAt: 100 } }), null);
});
