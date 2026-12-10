import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparePaceHumanMotion } from "./preparePaceHumanMotion";

describe("preparePaceHumanMotion", () => {
  /**
   * Pace a motion whose hands' span at a time scale is `had(tempo)` against a
   * need of 0.6 s, returning the time scales it was prepared at and what the
   * pacing gave.
   */
  async function pace(
    had: (tempo: number) => number,
  ): Promise<{ tempos: number[]; outcome: number | AutoMovieMotionHumanRefusal }> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const tempos: number[] = [];
    const paced = preparePaceHumanMotion(
      (context: IAutoMovieMotionHumanActionContext): number => {
        const tempo: number = context.tempo ?? 1;
        tempos.push(tempo);
        if (had(tempo) >= 0.6 - 1e-12) return tempo;
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "duration",
          value: had(tempo),
          feasible: { kind: "range", minimum: 0.6, maximum: null, unit: "s" },
          reason: "the hand cannot arrive in time",
          fix: "give the action more time",
        });
      },
    );
    try {
      return { tempos, outcome: paced(motionActionContext(body, {})).motion };
    } catch (error: unknown) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal, "a refusal");
      return { tempos, outcome: error };
    }
  }

  test("slows a span its action's time stretches whole by the factor its refusal names", async () => {
    const { tempos, outcome } = await pace((tempo: number): number => 0.4 * tempo);
    assert.deepEqual(tempos, [1, 1.5], "one preparation more, 0.6 / 0.4 times slower");
    assert.equal(outcome, 1.5, "met at that time");
  });

  test("refuses a span another clock holds without preparing it slower again", async () => {
    // A stroke pinned to speech at both ends keeps its span however slow the
    // action runs: the secant through the two refusals has no slope.
    const { tempos, outcome } = await pace((): number => 0.4);
    assert.deepEqual(tempos, [1, 1.5], "no third preparation");
    assert.ok(
      outcome instanceof AutoMovieMotionHumanRefusal &&
        outcome.kind === "reach" &&
        outcome.axis === "duration" &&
        outcome.feasible === null &&
        /did not grow/.test(outcome.reason),
      "refused with no feasible time",
    );
  });

  test("refuses a span that grows less than its action's time with the time the secant gives", async () => {
    // Held at one end: 0.1 s fixed and 0.2 s per unit of time scale, 0.3 s at
    // the first time; 0.6 s comes at (0.6 - 0.1) / 0.2 = 2.5 times the time.
    const { tempos, outcome } = await pace((tempo: number): number => 0.1 + 0.2 * tempo);
    assert.deepEqual(tempos, [1, 2], "no preparation at the secant's time");
    assert.ok(
      outcome instanceof AutoMovieMotionHumanRefusal &&
        outcome.feasible === null &&
        /only at 2\.500 times its time/.test(outcome.reason),
      "names the time the span needs",
    );
  });
});
