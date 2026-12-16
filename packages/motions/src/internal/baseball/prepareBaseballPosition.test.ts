import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBaseball, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { prepareBaseballPosition } from "./prepareBaseballPosition";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

async function contextOf(
  params: IAutoMovieMotionHumanBaseball.IParams,
): Promise<IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBaseball.IParams>> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  return { ...motionActionContext(body, params), dominance: { hand: "right", foot: "right" } };
}

/**
 * A fielder without a ball fits both arms and publishes the ready cue once.
 */
test("prepares a ground-ball position with both arms and the ready cue", async (): Promise<void> => {
  const result: ReturnType<typeof prepareBaseballPosition> = prepareBaseballPosition(
    await contextOf({ kind: "groundBall", hold: 0.4 }),
  );
  assert.ok(result.success);
  const names: string[] = result.value.events.map(({ name }) => name);
  assert.equal(names.filter((name: string): boolean => name === "ready").length, 1);
  assert.ok(names.indexOf("set") < names.indexOf("ready"));
  assert.ok(names.indexOf("ready") < names.indexOf("relax"));
});

/**
 * A negative hold refuses before any arm is fitted.
 */
test("refuses a negative hold on the hold parameter", async (): Promise<void> => {
  const result: ReturnType<typeof prepareBaseballPosition> = prepareBaseballPosition(
    await contextOf({ kind: "groundBall", hold: -1 }),
  );
  assert.equal(result.success, false);
  assert.ok(!result.success && result.errors.some((error) => JSON.stringify(error).includes("hold")));
});
