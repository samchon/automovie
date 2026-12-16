import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareDanceTurn } from "./prepareDanceTurn";

test("an underarm turn publishes each stroke phase once, from the stroke bound over the steps", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const turn: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareDanceTurn(
    motionActionContext<AutoMovieMotionHumanWorkout.IDanceTurn>(body, { kind: "underarmTurn", count: 3, side: "left" }),
  ));
  const names: readonly string[] = turn.events.map(({ name }: IAutoMovieMotionEvent): string => name);
  assert.deepEqual(names.filter((name: string, i: number): boolean => names.indexOf(name) !== i), []);
  for (const name of ["prepare", "strokeStart", "strokeEnd", "retract", "step1", "step2", "step3"])
    assert.ok(names.includes(name), `the turn publishes ${name}`);
});
