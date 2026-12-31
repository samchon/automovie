import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { prepareMassTransfer } from "./prepareMassTransfer";

const origin = { x: 0, y: 0, z: 0 };
const span = { begin: 0, end: 1 };
const interval = { start: 0, end: 1 };
const topology = { bearers: [[], [0]], burdens: [[1], []], depth: [0, 1], mass: [2, 1] };
const carried = (weight: number) => ({
  phase: 0, bodies: Int32Array.of(1), interval, mass: 1,
  centre: standCurve("place", [2, 0, 0], interval),
  load: {
    force: standCurve("place", [0, weight, 0], interval),
    moment: standCurve("place", [0, 0, 3], interval),
  },
});

test.each([8, 16])("one stable transfer checks two boundaries and selects one record for %i samples", (count) => {
  for (const weight of [7, 11, 7]) {
    let lookups = 0;
    let reads = 0;
    const record = carried(weight);
    const press = prepareMassTransfer(0, span, () => {
      ++lookups;
      return topology;
    }, (group) => {
      ++reads;
      assert.equal(group, 1);
      return record;
    });
    for (let i = 0; i < count; ++i) {
      const x = i / count;
      const centre = { ...origin, x };
      const actual = press(x, "right", centre);
      assert.equal(actual.force.y, -weight);
      assert.equal(actual.moment.z, -3 - (2 - x) * weight);
      assert.deepEqual(actual, prepareMassTransfer(0, span, () => topology, () => record)(x, "right", centre));
    }
    assert.deepEqual([lookups, reads], [2, 1]);
  }
});

test("an interior change of bearer keeps both sides of the transfer on a reverse seek", () => {
  const free = { bearers: [[], []], burdens: [[], []], depth: [0, Infinity], mass: [1, 1] };
  const press = prepareMassTransfer(0, span, (second, side) =>
    second < 0.5 || (second === 0.5 && side === "left") ? topology : free, () => carried(7));
  assert.equal(press(1, "left", origin).force.y, 0);
  assert.equal(press(0.5, "right", origin).force.y, 0);
  assert.equal(press(0.5, "left", origin).force.y, -7);
  assert.equal(press(0, "right", origin).force.y, -7);
});
