import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { humanGraspHandOblique } from "./humanGraspHandOblique";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("humanGraspHandOblique", () => {
  test("computes opposite-sign symmetric palm diagonal angles within (0, 90) degrees for left and right hands", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const left: number = humanGraspHandOblique(body, "left");
    const right: number = humanGraspHandOblique(body, "right");
    assert.ok(Math.abs(left) > 0 && Math.abs(left) < 90);
    assert.ok(nclose(left, -right, 1e-4));
  });
});
