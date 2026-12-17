import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGive,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { give } from "./give";

describe("give", (): void => {
  test("keeps the entered stance under the head or trunk response with fresh cut tables", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    for (const part of ["head", "trunk"] as const) {
      const first: IAutoMovieMotionHumanPrepared = requireMotionValue(give(
        motionActionContext<IAutoMovieMotionHumanGive.IParams>(body, { part, intensity: 0.6 }),
      ));
      const second: IAutoMovieMotionHumanPrepared = requireMotionValue(give(
        motionActionContext<IAutoMovieMotionHumanGive.IParams>(body, { part, intensity: 0.6 }),
      ));
      assert.equal(first.decisive, "strokeStart");
      assert.ok(first.events.some(({ name }) => name === "strokeStart"));
      assert.deepEqual(Object.keys(first.interrupts).sort(), ["any", "knockdown", "stagger"]);
      assert.ok(first.accepts?.any !== undefined);
      assert.deepEqual(second.interrupts, first.interrupts);
      assert.notEqual(second.interrupts, first.interrupts);
      assert.notEqual(second.accepts, first.accepts);
    }
  });

  test("refuses the intensity and reads no entry, draw or clock input", async (): Promise<void> => {
    const body: Awaited<ReturnType<typeof humanFixtureBody>> = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams> =
      motionActionContext<IAutoMovieMotionHumanGive.IParams>(body, { intensity: 0 });
    const guarded: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGive.IParams> = {
      ...context,
      get entry(): never {
        throw new Error("a refused intensity must not read the entry");
      },
      get skill(): never {
        throw new Error("a refused intensity must not read the skill");
      },
      random: (): never => {
        throw new Error("a refused intensity must not draw");
      },
    };
    const result: ReturnType<typeof give> = give(guarded);
    assert.equal(result.value, null);
    assert.partialDeepStrictEqual(readMotionFinding(result), {
      kind: "parameter", axis: "intensity", value: 0,
    });
  });
});
