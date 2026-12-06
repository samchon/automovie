import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionSuperposedMinimumJerkPosition } from "./prepareMotionSuperposedMinimumJerkPosition";

describe("prepareMotionSuperposedMinimumJerkPosition", (): void => {
  const position = prepareMotionSuperposedMinimumJerkPosition([
    { displacement: { x: 2, y: 0, z: 0 }, start: 0, end: 2 },
    { displacement: { x: 0, y: 4, z: 0 }, start: 1, end: 3 },
  ]);
  const origin: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

  test("holds the origin before any unit starts", (): void => {
    assert.deepEqual(position(origin, -1), { x: 1, y: 1, z: 1 });
    assert.deepEqual(position(origin, 0), { x: 1, y: 1, z: 1 });
  });

  test("adds each unit's displacement times its quintic share, s(1/2) = 1/2", (): void => {
    assert.deepEqual(position(origin, 1), { x: 2, y: 1, z: 1 });
    assert.deepEqual(position(origin, 2), { x: 3, y: 3, z: 1 });
  });

  test("holds the full sum after every unit ends, leaving the origin unchanged", (): void => {
    assert.deepEqual(position(origin, 9), { x: 3, y: 5, z: 1 });
    assert.deepEqual(origin, { x: 1, y: 1, z: 1 });
  });
});
