import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { makeMotionKeyFraction, toMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction";
import type { IMotionKeyLocation } from "../key-clock/IMotionKeyLocation";
import type { ILane } from "./ILane";
import type { ISpan } from "./ISpan";
import { bindLanes } from "./bindLanes";

const lane: ILane = {
  values: [0, 1, 3],
  interpolation: [{ type: "stop" }, { type: "stop" }, { type: "velocity", velocity: 4 }],
  incoming: [9, 7, 4],
  outgoing: [5, 6, 8],
  positions: [0, 1, 3].map(toMotionKeyFraction),
  slopes: [makeMotionKeyFraction(1n), makeMotionKeyFraction(2n)],
};
const spans: ISpan[] = [
  { stop: true, lanes: [{ position: [], rates: [], at: (u: number): number => 10 + u, speed: (u: number): number => 20 + u }], hulls: [], speedBound: 0, peak: undefined },
  { stop: false, lanes: [{ position: [], rates: [], at: (u: number): number => 30 + u, speed: (u: number): number => 40 + u }], hulls: [], speedBound: 0, peak: undefined },
];
const measure = bindLanes([lane], spans, (read: (axis: number) => number): number => read(0));
const inside = (segment: number, share: number): IMotionKeyLocation => ({ type: "inside", segment, share });

describe("bindLanes", () => {
  test("reads exact key values and holds the end values", () => {
    assert.deepEqual(
      [{ type: "key", key: 1 }, { type: "hold", key: 0 }, { type: "hold", key: 2 }].map((at) => measure.value(at as IMotionKeyLocation)),
      [1, 0, 3],
    );
  });

  test("reads a stop span by the minimum-jerk share and its rate by 16u²(1 - u)²", () => {
    assert.equal(measure.value(inside(0, 0.25)), 10 + 53 / 512);
    assert.equal(measure.rate(inside(0, 0.25), false), 20 + 0.5625);
    assert.equal(measure.value(inside(1, 0.25)), 30.25);
    assert.equal(measure.rate(inside(1, 0.25), true), 40.25);
  });

  test("reads one-sided key tangents and a zero rate at holds and outer ends", () => {
    const key = (k: number): IMotionKeyLocation => ({ type: "key", key: k });
    assert.deepEqual([measure.rate(key(1), true), measure.rate(key(1), false)], [7, 6]);
    assert.deepEqual([measure.rate(key(0), true), measure.rate(key(2), false)], [0, 0]);
    assert.deepEqual([measure.rate(key(0), false), measure.rate(key(2), true)], [5, 4]);
    assert.equal(measure.rate({ type: "hold", key: 2 }, true), 0);
  });
});
