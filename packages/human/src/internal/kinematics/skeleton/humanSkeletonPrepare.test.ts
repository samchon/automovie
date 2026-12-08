import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanParameters } from "@automovie/interface";

import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { humanSkeletonPrepare } from "./humanSkeletonPrepare";

describe("humanSkeletonPrepare", () => {
  test("refuses a stature that is not positive before reading any calibration", () => {
    for (const stature of [0, -1755.81]) {
      const params: IAutoMovieHumanParameters = {
        ...M_AVERAGE.params,
        body: { ...M_AVERAGE.params.body, anatomy: { ...M_AVERAGE.params.body.anatomy, stature } },
      };
      assert.throws(() => humanSkeletonPrepare(params), /requires a positive stature/);
    }
  });
});
