import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";

import { readGestureTouchPadding } from "./readGestureTouchPadding";

describe("readGestureTouchPadding", () => {
  test("gives a small non-negative skin padding, equal for either hand of the body", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const left: number = readGestureTouchPadding(body, "left");
    assert.ok(left >= 0 && left < 0.02, `${left}`);
    assert.ok(nclose(left, readGestureTouchPadding(body, "right"), 1e-9));
  });
});
