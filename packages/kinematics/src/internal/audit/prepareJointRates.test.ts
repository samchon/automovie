import { AutoMovieGeometryMath as Math3, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareJointRates } from "./prepareJointRates";

function pose(t: number, offset: number) {
  const place = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: Q.identity() });
  return new Map([["hips", place(t)], ["leftHand", place(t + offset)], ["rightHand", place(t - offset)]]);
}

test("the hip translation cancels and several reversing joints share each refinement", () => {
  const reads = new Set<number>();
  const failures: string[] = [];
  function sample(t: number) {
    assert.ok(!reads.has(t));
    reads.add(t);
    return pose(t, 0);
  }
  const observe = prepareJointRates(sample, (axis, _time, name, value, limit) => {
    if (value > limit) failures.push(axis + "." + name);
  }, assert.fail);
  observe(pose(0, 0), pose(0.5, 16), 0, 0.5);
  observe(pose(0.5, 16), pose(1, 0), 0.5, 1);
  assert.equal(reads.size, 22);
  assert.deepEqual(failures.sort(), ["reversal.leftHand", "reversal.rightHand", "speed.leftHand",
    "speed.leftHand", "speed.rightHand", "speed.rightHand"]);
});

test("a steady or sub-threshold motion requires no additional poses", () => {
  const observe = prepareJointRates(() => assert.fail(), (_axis, _time, _name, value, limit) => {
    assert.ok(value <= limit);
  }, assert.fail);
  observe(pose(0, 0), pose(0.5, 0.01), 0, 0.5);
  observe(pose(0.5, 0.01), pose(1, 0), 0.5, 1);
});

test("adjacent float64 knots never suppress non-zero relative joint speed", () => {
  const t0 = 7 / 3;
  const t1 = Math3.adjacentFloat64(t0, true);
  const failures: string[] = [];
  const observe = prepareJointRates(() => assert.fail(), (axis, _time, name, value, limit) => {
    if (value > limit) failures.push(axis + "." + name);
  }, assert.fail);
  observe(pose(t0, 0), pose(t1, 0), t0, t1);
  assert.deepEqual(failures, []);
  for (const displacement of [1e-8, 1e-4]) {
    observe(pose(t0, 0), pose(t1, displacement), t0, t1);
    assert.deepEqual(failures.sort(), ["speed.leftHand", "speed.rightHand"]);
    failures.length = 0;
  }
});
