import type { IAutoMovieGaitLimb } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { assertUniqueGaitAxes } from "./assertUniqueGaitAxes";

const limb = (bone: string, axis?: IAutoMovieGaitLimb["axis"]): IAutoMovieGaitLimb =>
  ({ bone, ...(axis === undefined ? {} : { axis }) }) as IAutoMovieGaitLimb;

describe("assertUniqueGaitAxes", () => {
  test("admits one row per bone and axis", () => {
    assertUniqueGaitAxes([limb("leftUpperLeg"), limb("leftUpperLeg", "abduction"), limb("rightUpperLeg")]);
  });

  test("treats a missing axis as flexion", () => {
    assert.throws(
      () => assertUniqueGaitAxes([limb("leftUpperLeg"), limb("leftUpperLeg", "flexion")]),
      /duplicate gait row for leftUpperLeg\.flexion/,
    );
  });
});
