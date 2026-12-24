import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareWayLeg } from "./prepareWayLeg";
import { wayTurn } from "./wayTurn";

const NONE = wayTurn(undefined, { x: 0, z: 1 }, 1, {}, () => assert.fail());
const [NORTH, EAST, SOUTH] = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }] as const;
const near = (measured: number, expected: number): boolean => Math.abs(measured - expected) <= 1e-12;

test("a bend takes the same place from both of its legs, square to the way", () => {
  const turn = wayTurn(NORTH, EAST, 1, { radius: 3 }, () => assert.fail());
  assert.ok(near(turn.tangent, 3) && near(turn.angle, Math.PI / 4));
  assert.equal(turn.side, 1);
  const into = prepareWayLeg(6, NONE, turn);
  assert.ok(near(into.length, 3 + 3 * Math.PI / 4));
  const last = into.pieces({ near: 1, far: 1, low: 0, high: 1, steps: null }).at(-1)!;
  const [x, z] = [(last.far.left.x + last.far.right.x) / 2, (last.far.left.z + last.far.right.z) / 2];
  // The bend turns about (3, 3).
  assert.ok(near(x, 3 - 3 * Math.SQRT1_2) && near(z, 3 + 3 * Math.SQRT1_2));
  assert.equal(last.far.y, 1);
  const out = prepareWayLeg(6, turn, NONE).pieces({ near: 1, far: 1, low: 1, high: 1, steps: null })[0]!;
  // The next leg looks along +X, so its right is -Z and its start lies at (0, 6).
  for (const side of ["left", "right"] as const) {
    assert.ok(near(out.near[side].z, last.far[side].x));
    assert.ok(near(6 - out.near[side].x, last.far[side].z));
  }
});

test("steps of any height share the way evenly round a bend and turn with it", () => {
  const turn = wayTurn(NORTH, { x: -1, z: 0 }, 0.5, { radius: 1 }, () => assert.fail());
  const steps = prepareWayLeg(1, NONE, turn).pieces({ near: 0.5, far: 0.5, low: 0, high: 1, steps: [0, 0.25, 0.5, 0.625, 1] });
  assert.deepEqual(steps.map(({ tread }) => tread), [[0, 0.25], [0.25, 0.5], [0.5, 0.625], [0.625, 1]]);
  for (const [i, { near: from, far }] of steps.entries()) {
    if (i) assert.deepEqual(from.left, steps[i - 1]!.far.left);
    // Half a metre about the middle, and half as deep there as the going at one metre.
    assert.ok(near(Math.hypot(far.left.x - from.left.x, far.left.z - from.left.z), Math.sin(Math.PI / 32)));
  }
});

test("a corner without a radius has mitred borders and stays level round them", () => {
  const turn = wayTurn(NORTH, EAST, 1, { landing: 4 }, () => assert.fail());
  assert.ok(near(turn.skew, 1));
  assert.equal(turn.level, 2);
  const [climb, flat] = prepareWayLeg(6, NONE, turn).pieces({ near: 1, far: 1, low: 0, high: 1, steps: null });
  assert.deepEqual([climb!.far.left.z, climb!.far.y, flat!.near.y, flat!.far.y], [4, 1, 1, 1]);
  assert.ok(near(flat!.far.left.z, 7) && near(flat!.far.right.z, 5));
});

test("a turn that cannot be made is told and becomes a corner", () => {
  const told: (string | null)[] = [];
  const tell = (field: "radius" | null): void => { told.push(field); };
  assert.equal(wayTurn(NORTH, EAST, 1, { radius: 1 }, tell).radius, 0);
  assert.equal(wayTurn(NORTH, SOUTH, 1, {}, tell).skew, 0);
  assert.equal(wayTurn(NORTH, NORTH, 1, { radius: 0.5 }, tell).skew, 0);
  assert.deepEqual(told, ["radius", null]);
});
