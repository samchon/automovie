import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { HumanBendSolveFixture } from "../test/motions/HumanBendSolveFixture";
import { prepareHumanBendForearmLevel } from "./prepareHumanBendForearmLevel";
import { prepareHumanBendLevel } from "./prepareHumanBendLevel";
import { prepareHumanBendSolve } from "./prepareHumanBendSolve";

const { accepted, assertOnWristCircle, bendFixture, preparePreset } = HumanBendSolveFixture;

test("moves elbow height toward the correct level objective while keeping both segment lengths", async (): Promise<void> => {
  const fixture = await bendFixture();
  const { body, posture, shoulder, point } = fixture;
  const fixed = { body, side: "left" } as const;
  const goal = { posture, point };
  const neutral: IAutoMovieVector3 =
    accepted(prepareHumanBendSolve(fixed, preparePreset)(goal));
  const upper: IAutoMovieVector3 =
    accepted(prepareHumanBendLevel(fixed, preparePreset)(goal));
  const forearm: IAutoMovieVector3 =
    accepted(prepareHumanBendForearmLevel(fixed, preparePreset)(goal));

  assertOnWristCircle(fixture, point, upper);
  assertOnWristCircle(fixture, point, forearm);
  assert.ok(Math.abs(upper.y - shoulder.y) <= Math.abs(neutral.y - shoulder.y) + 0.001);
  assert.ok(Math.abs(forearm.y - point.y) <= Math.abs(neutral.y - point.y) + 0.001);
});
