import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMassCourse } from "../mass-movement/IMassCourse";
import { layMassTrack } from "../mass-movement/layMassTrack";
import { prepareLevelFrame } from "../mass-movement/prepareLevelFrame";

const zero = { x: 0, y: 0, z: 0 };
const up = { ...zero, y: 1 };

/** A horizontal wish supplies an interior knot without prescribing its height. */
function height(mode: "free" | "held" | "unknown" | "sliding" | "bent", sign: number) {
  const y = mode === "bent" ? 0.8 : 0.96;
  const point = { place: { ...zero, y }, rate: zero };
  const middle = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  } as const;
  const course: IMassCourse = {
    base: null, start: point, end: point,
    wants: [{
      second: 0.4, weight: 1, rank: 0,
      along: mode === "held" ? [{ direction: up, place: y }] : [{ direction: { ...zero, z: 1 }, place: sign * 0.28 }],
    }],
    stretches: [{
      begin: 0, end: 1, holders: [], law: "borne", pushes: [], joins: [],
      source: {
        phase: 0, interval: { start: 0, end: 1 }, mass: 60, applied: [], inner: null,
        contacts: [{ moves: null, at: {
          relation: 0, normal: up, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
          corners: [-0.6, 0.6].flatMap((z) => [-0.1, 0.1].map((x) => ({ x, y: 0, z }))),
        } }],
        reaches: [{
          span: 1, fixed: mode !== "sliding", middle,
          ...(mode === "unknown" ? {} : { bars: [0.6, 0.4] as const }),
        }],
      },
    }],
  };
  const track = layMassTrack(course, {
    frame: prepareLevelFrame(up), gravity: { ...zero, y: -10 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  }, () => ({ place: zero, rate: zero }), {
    seconds: [0, 0.4, 1],
    read: (second) => {
      const u = second < 0.4 ? second / 0.4 : (1 - second) / 0.6;
      const slope = second < 0.4 ? 1 / 0.4 : -1 / 0.6;
      return {
        place: { ...zero, z: sign * 0.28 * u * u * (3 - 2 * u) },
        rate: { ...zero, z: sign * 0.28 * 6 * u * (1 - u) * slope },
      };
    },
  }, [null], () => [], [[]]);
  assert.deepEqual(track.seconds, [0, 0.4, 1]);
  assert.deepEqual(track.read(0, "right"), point);
  assert.deepEqual(track.read(1, "left"), point);
  return track.read(0.4, "right").place.y;
}

test("a free height keeps a pinned hinge bent at the furthest horizontal key", () => {
  for (const sign of [-1, 1]) {
    const y = height("free", sign);
    // At 0.96 m, the 0.28 m horizontal offset straightens a one metre chain.
    // Keeping the bend unchanged requires sqrt(0.96^2 - 0.28^2) metres.
    assert.ok(y >= 0.91 && y < 0.94, String(y));
  }
});

test("stated heights, generic spans, sliding contacts and bent chains keep their keys", () => {
  for (const mode of ["held", "unknown", "sliding", "bent"] as const)
    assert.equal(height(mode, 1), mode === "bent" ? 0.8 : 0.96);
});

test("boundTwoLinkAxisReach prevents easing across an inner reach hole on unequal links", () => {
  const zeroV = { x: 0, y: 0, z: 0 };
  const upV = { ...zeroV, y: 1 };
  const point = { place: { x: 0, y: 0.99, z: 0 }, rate: zeroV };
  const middle = {
    kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12),
  } as const;
  const course: IMassCourse = {
    base: null, start: point, end: point,
    wants: [{
      second: 0.4, weight: 1, rank: 0,
      along: [{ direction: { ...zeroV, z: 1 }, place: 0.1 }],
    }],
    stretches: [{
      begin: 0, end: 1, holders: [], law: "borne", pushes: [], joins: [],
      source: {
        phase: 0, interval: { start: 0, end: 1 }, mass: 60, applied: [], inner: null,
        contacts: [{ moves: null, at: {
          relation: 0, normal: upV, friction: 1, most: null, share: null, force: null, habit: null, pull: null,
          corners: [-0.6, 0.6].flatMap((z) => [-0.1, 0.1].map((x) => ({ x, y: 0, z }))),
        } }],
        // Unequal bars [0.8, 0.2] create an inner reach hole of radius |0.8 - 0.2| = 0.6 m
        reaches: [{ span: 1, fixed: true, middle, bars: [0.8, 0.2] as const }],
      },
    }],
  };
  const track = layMassTrack(course, {
    frame: prepareLevelFrame(upV), gravity: { ...zeroV, y: -10 },
    fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
  }, () => ({ place: zeroV, rate: zeroV }), {
    seconds: [0, 0.4, 1],
    read: (second) => {
      const u = second < 0.4 ? second / 0.4 : (1 - second) / 0.6;
      const slope = second < 0.4 ? 1 / 0.4 : -1 / 0.6;
      return {
        place: { ...zeroV, z: 0.1 * u * u * (3 - 2 * u) },
        rate: { ...zeroV, z: 0.1 * 6 * u * (1 - u) * slope },
      };
    },
  }, [null], () => [], [[]]);
  const yMid = track.read(0.4, "right").place.y;
  // Must remain strictly above the inner reach hole sqrt(0.6^2 - 0.1^2) = 0.5916 m!
  assert.ok(yMid > 0.6 && yMid <= 0.99, `expected y above inner hole 0.6 m, got ${yMid}`);
});
