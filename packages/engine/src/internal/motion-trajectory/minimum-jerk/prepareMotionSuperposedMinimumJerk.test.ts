import type { IAutoMovieSuperposeMinimumJerk, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionSuperposedMinimumJerk } from "./prepareMotionSuperposedMinimumJerk";
import { prepareMotionSuperposedMinimumJerkPosition } from "./prepareMotionSuperposedMinimumJerkPosition";

describe("prepareMotionSuperposedMinimumJerk", () => {
  test("combines overlapping unit clocks with the same position-only result", (): void => {
    const units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[] = [
      { displacement: { x: 4, y: 0, z: 0 }, start: 0, end: 2 },
      { displacement: { x: 0, y: 6, z: 0 }, start: 1, end: 3 },
    ];
    const origin: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const state = prepareMotionSuperposedMinimumJerk(units);
    const position = prepareMotionSuperposedMinimumJerkPosition(units);

    assert.deepEqual(state(origin, 1), {
      position: { x: 3, y: 2, z: 3 },
      velocity: { x: 3.75, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
    });
    assert.deepEqual(position(origin, 1), { x: 3, y: 2, z: 3 });
    assert.deepEqual(position(origin, 3), { x: 5, y: 8, z: 3 });
  });
});
