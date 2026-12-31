import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMassCourse } from "./mass-movement/IMassCourse";
import type { IMassPoint } from "./mass-movement/IMassPoint";
import { leanMass } from "./mass-movement/leanMass";
import { prepareLevelFrame } from "./mass-movement/prepareLevelFrame";
import { readMassWay } from "./mass-movement/readMassWay";

const ZERO = { x: 0, y: 0, z: 0 };
const UP = { ...ZERO, y: 1 };

test.each([16, 32])("work bounds K2 reads both sides among %i pieces", (count) => {
  let visits = 0;
  const way = Array.from({ length: count }, (_, index) => ({
    get begin() {
      ++visits;
      return index;
    },
    read: (seconds: number): IMassPoint => ({
      place: { x: index, y: seconds, z: 0 },
      rate: ZERO,
    }),
  }));
  for (const second of [count - 1, 0, count / 2, count - 0.5, count - 1])
    for (const side of ["right", "left"] as const) {
      const piece = Math.max(0, side === "right" ? Math.floor(second) : Math.ceil(second) - 1);
      const before = visits;
      assert.deepEqual(readMassWay(way, second, side), {
        place: { x: piece, y: second - piece, z: 0 }, rate: ZERO,
      });
      assert.ok(visits - before <= Math.ceil(Math.log2(count)) + 1, String(visits - before));
    }
});

test.each([16, 32])("work bounds K2 groups %i unordered wishes once", (count) => {
  const world = {
    frame: prepareLevelFrame(UP), gravity: { ...ZERO, y: -9.81 }, fall: 9.81,
    tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  };
  const contact = {
    relation: 0, normal: UP, habit: null, friction: 0.8, most: null,
    pull: 0, share: null, force: null,
    corners: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, y: 0, z }))),
  };
  const course: IMassCourse = {
    stretches: [{
      source: {
        phase: 0, interval: { start: 0, end: 1 }, mass: 70, applied: [], inner: null,
        contacts: [{ at: contact, moves: null }],
      },
      begin: 0, end: 1, joins: [], pushes: [], holders: [], law: "borne",
    }],
    start: { place: UP, rate: ZERO }, end: null, base: null, wants: [],
  };
  const direction = { ...ZERO, x: 1 };
  for (const offset of [0, 0.01, 0]) {
    let visits = 0;
    const wants = Array.from({ length: count }, (_, i) => ({
      get second() {
        ++visits;
        return (count - i) / (count + 1);
      },
      rank: 1, weight: 1, along: [{ direction, place: offset }],
    }));
    const [unused] = leanMass({ ...course, wants }, { ...world, fall: 0 }, () => []);
    assert.equal(unused, null);
    const skipped = visits;
    visits = 0;
    const [led] = leanMass({ ...course, wants }, world, () => []);
    assert.ok(led);
    const [cold] = leanMass({ ...course, wants: wants.map(({ second, ...one }) => ({
      second, ...one,
    })).reverse() }, world, () => []);
    assert.ok(cold);
    for (const second of [1, 0, 1 / (count + 1), 0.5, 1])
      for (const side of ["right", "left"] as const) {
        const point = led.read(second, side);
        assert.deepEqual(point, cold.read(second, side));
        if (offset === 0) assert.ok(Math.hypot(point.place.x, point.place.z) === 0);
      }
    assert.ok(visits <= 3 * count, String(visits));
    assert.equal(skipped, 0);
  }
});
