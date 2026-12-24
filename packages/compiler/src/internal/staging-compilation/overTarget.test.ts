import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IAddedLayer } from "./IAddedLayer";
import { lessAdded } from "./lessAdded";
import { lineCurve } from "./lineCurve";
import { overTarget } from "./overTarget";

/** Three coordinates of a body over 4 seconds. The first two rise by 3 a second beside their movement. */
const LAYER: Pick<IAddedLayer, "pieces" | "parts"> = {
  pieces: [{ body: 0, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, coordinates: [null, null, null], still: new Float64Array(3) }],
  parts: [0, 1].map((coordinate) => ({ statement: 9, body: 0, coordinate, curve: lineCurve("scalar", 1, 3, [0], [6]) })),
};

const poseOf = (rates: Float64Array | null): IAutoMovieResolvedPose => ({
  bodies: [0, 1].map((body) => ({ body, root: TRIAL_ORIGIN, values: Float64Array.of(10, 20, 30), velocity: null, rates })),
});
const POSE: IAutoMovieResolvedPose = poseOf(Float64Array.of(4, 5, 6));

describe("The pose from which a target is solved once more", (): void => {
  const ask = (second: number, coordinates: readonly number[], carried: readonly number[]): readonly number[] | null => {
    const near = overTarget({
      added: LAYER, knot: { second, pose: POSE }, open: [{ body: 0, root: false, coordinates: Int32Array.from(coordinates) }],
      carried: (_, freedom) => carried.includes(freedom as number),
    });
    if (near === null) return null;
    assert.deepEqual(near.bodies.map(({ rates }) => rates), [null, null]);
    assert.deepEqual([...near.bodies[1]!.values], [10, 20, 30]);
    return [...near.bodies[0]!.values];
  };

  test("the additions lie on what was open and was solved without them", (): void => {
    assert.deepEqual(ask(2, [0, 1, 2], []), [13, 23, 30]);
    assert.deepEqual(ask(2, [0, 1, 2], [1]), [13, 20, 30]);
    assert.deepEqual(ask(2, [1], []), [10, 23, 30]);
  });

  test("the pose stands where nothing is added to it", (): void => {
    assert.equal(ask(0.5, [0, 1, 2], []), null);
    assert.equal(ask(2, [2], []), null);
    assert.equal(ask(2, [0, 1], [0, 1]), null);
  });
});

describe("A pose without its additions", (): void => {
  test("the way goes to what is left, in value and in rate", (): void => {
    const [own, other] = lessAdded(LAYER, POSE, 2).bodies;
    assert.deepEqual([[...own!.values], [...own!.rates!]], [[7, 17, 30], [1, 2, 6]]);
    assert.equal(other, POSE.bodies[1]);
  });

  test("a rate that is not known stays unknown", (): void => {
    assert.equal(lessAdded(LAYER, poseOf(null), 2).bodies[0]!.rates, null);
  });

  test("the pose is the same object where nothing is added", (): void => {
    assert.equal(lessAdded(LAYER, POSE, 0.5), POSE);
  });
});
