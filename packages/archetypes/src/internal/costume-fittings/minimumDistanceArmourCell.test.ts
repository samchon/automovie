import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { minimumDistanceArmourCell } from "./minimumDistanceArmourCell";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function square(z: number): readonly IAutoMovieVector3[] {
  return [
    { x: -1, y: -1, z },
    { x: 1, y: -1, z },
    { x: 1, y: 1, z },
  ];
}

describe("minimumDistanceArmourCell", (): void => {
  test("returns the nearest face plane of the course", (): void => {
    assert.ok(
      Math.abs(
        minimumDistanceArmourCell([square(3), square(-0.5), square(2)], ORIGIN) -
          0.5,
      ) < 1e-12,
    );
  });

  test("refuses a course with no face", (): void => {
    assert.throws((): void => {
      minimumDistanceArmourCell([], ORIGIN);
    }, RangeError);
  });

  test("refuses a face whose plane passes through the centre", (): void => {
    assert.throws((): void => {
      minimumDistanceArmourCell([square(1), square(0)], ORIGIN);
    }, RangeError);
  });
});
