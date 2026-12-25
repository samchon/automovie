import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { lessAdded } from "../frame-adding/lessAdded";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { nearAll } from "../test/trial/nearAll";
import { overTarget } from "./overTarget";

const { angle } = TRIAL_SETTING.tolerance;

/** Three turns of a body over 4 seconds. The first two rise by 3 degrees a second beside their movement. */
const LAYER: Pick<IAddedLayer, "pieces" | "parts" | "tolerances"> = {
  pieces: [{ body: 0, interval: { start: 0, end: 4 }, holder: -1, place: null, attitude: null, coordinates: [null, null, null], still: new Float64Array(3) }],
  parts: [0, 1].map((coordinate) => ({ statement: 9, body: 0, coordinate, curve: lineCurve("scalar", 1, 3, [0], [6]) })),
  tolerances: [0, 1].map(() => Float64Array.of(angle, angle, angle)),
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
    nearAll(ask(2, [0, 1, 2], [])!, [13, 23, 30], angle / 8, "both");
    nearAll(ask(2, [0, 1, 2], [1])!, [13, 20, 30], angle / 8, "one is carried");
    nearAll(ask(2, [1], [])!, [10, 23, 30], angle / 8, "one is open");
  });

  test("what is added within the tolerance asks for no second solve", (): void => {
    // Both have risen by 3 degrees a second since 1 s.
    assert.equal(ask(1 + (0.9 * angle) / 3, [0, 1, 2], []), null);
    assert.notEqual(ask(1 + (1.1 * angle) / 3, [0, 1, 2], []), null);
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
    nearAll([...own!.values], [7, 17, 30], angle / 8, "values");
    nearAll([...own!.rates!], [1, 2, 6], angle / 8, "rates");
    assert.equal(other, POSE.bodies[1]);
  });

  test("a rate that is not known stays unknown", (): void => {
    assert.equal(lessAdded(LAYER, poseOf(null), 2).bodies[0]!.rates, null);
  });

  test("the pose is the same object where nothing is added", (): void => {
    assert.equal(lessAdded(LAYER, POSE, 0.5), POSE);
  });
});
