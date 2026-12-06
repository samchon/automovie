import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { translateHumanGroupBounds } from "./translateHumanGroupBounds";

describe("translateHumanGroupBounds", () => {
  test("moves both corners by the offset and keeps the extent", () => {
    const box: IAutoMoviePhysicalShapeBounds.IResult = {
      min: { x: -0.5, y: 0, z: 1 },
      max: { x: 0.5, y: 2, z: 1.25 },
    };
    const moved: IAutoMoviePhysicalShapeBounds.IResult = translateHumanGroupBounds(box, { x: 1, y: -0.5, z: 0.25 });
    assert.deepEqual(moved, {
      min: { x: 0.5, y: -0.5, z: 1.25 },
      max: { x: 1.5, y: 1.5, z: 1.5 },
    });
    // The input stays as it was.
    assert.deepEqual(box.min, { x: -0.5, y: 0, z: 1 });
  });

  test("returns to the original box under the opposite offset", () => {
    const box: IAutoMoviePhysicalShapeBounds.IResult = {
      min: { x: 0.125, y: 0.25, z: 0.5 },
      max: { x: 1, y: 2, z: 4 },
    };
    const there: IAutoMoviePhysicalShapeBounds.IResult = translateHumanGroupBounds(box, { x: 0.5, y: 0.25, z: -1 });
    assert.deepEqual(translateHumanGroupBounds(there, { x: -0.5, y: -0.25, z: 1 }), box);
  });
});
