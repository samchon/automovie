import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { prepareGroupReaction } from "./prepareGroupReaction";

describe("prepareGroupReaction", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  function names(plan: IAutoMovieMotionHumanPrepared): readonly string[] {
    return plan.events.map((event: IAutoMovieMotionEvent): string => event.name);
  }

  test("A resolved focus publishes the settled reaction and its cut", (): void => {
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareGroupReaction(
      motionActionContext<IAutoMovieMotionHumanGroup.IReaction>(body, {
        reaction: "cheer",
        target: { kind: "point", at: { x: 0, y: 1.6, z: 4 }, frame: "world" },
      }),
    ));
    assert.equal(plan.decisive, "reaction");
    assert.ok(names(plan).includes("reactionSettled"));
    assert.ok(!names(plan).includes("waiting"));
    assert.equal(plan.interrupts?.any?.length, 1);
  });

  test("An unresolved focus skips the gaze and keeps the placed stroke without the cut", (): void => {
    const result: ReturnType<typeof prepareGroupReaction> = prepareGroupReaction(
      motionActionContext<IAutoMovieMotionHumanGroup.IReaction>(body, {
        reaction: "cheer",
        target: { kind: "person", subject: "absent", region: "face" },
      }),
    );
    assert.ok(!result.success && result.value !== null);
    assert.equal(readMotionFinding(result).value, "absent");
    assert.equal(result.value.decisive, undefined);
    // A retained prefix authorizes no exit.
    assert.deepEqual(result.value.interrupts, {});
  });

  test("Each reaction publishes its own settled cut", (): void => {
    function prepare(): IAutoMovieMotionHumanPrepared {
      return requireMotionValue(prepareGroupReaction(
        motionActionContext<IAutoMovieMotionHumanGroup.IReaction>(body, {
          reaction: "cheer",
          target: { kind: "point", at: { x: 0, y: 1.6, z: 4 }, frame: "world" },
        }),
      ));
    }
    const first: IAutoMovieMotionHumanPrepared = prepare();
    const second: IAutoMovieMotionHumanPrepared = prepare();
    assert.deepEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.interrupts, first.interrupts);
    assert.notEqual(second.interrupts.any, first.interrupts.any);
  });
});
