import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readGestureTouchPadding } from "./readGestureTouchPadding";

describe("readGestureTouchPadding", () => {
  test("gives a small non-negative skin padding, equal for either hand of the body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const left: number = readGestureTouchPadding(body, "left");
    assert.ok(left >= 0 && left < 0.02, `${left}`);
    assert.ok(nclose(left, readGestureTouchPadding(body, "right"), 1e-9));
  });
});
