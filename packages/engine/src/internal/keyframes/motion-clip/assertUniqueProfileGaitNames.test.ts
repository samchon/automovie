import type { IAutoMovieGait } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { assertUniqueProfileGaitNames } from "./assertUniqueProfileGaitNames";

const gait = (name: string): IAutoMovieGait => ({ name }) as IAutoMovieGait;

describe("assertUniqueProfileGaitNames", () => {
  test("admits distinct names", () => {
    assertUniqueProfileGaitNames([gait("walk"), gait("trot"), gait("gallop")]);
    assertUniqueProfileGaitNames([]);
  });

  test("refuses a repeated name, even apart", () => {
    assert.throws(() => assertUniqueProfileGaitNames([gait("walk"), gait("trot"), gait("walk")]), /duplicate profile gait name walk/);
  });
});
