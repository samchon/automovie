import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_ARM_PREPARATION_ABORT } from "../arm-pose-planning/HUMAN_ARM_PREPARATION_ABORT";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparePaceHumanMotion } from "./preparePaceHumanMotion";

describe("preparePaceHumanMotion", () => {
  /**
   * Pace a motion whose hands' span at a time scale is `had(tempo)` against a
   * need of 0.6 s by default, returning the time scales it was prepared at and what the
   * pacing gave.
   */
  async function pace(
    had: (tempo: number) => number,
    required: (tempo: number) => number = (): number => 0.6,
  ): Promise<IPaceTrial> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const tempos: number[] = [];
    const paced = preparePaceHumanMotion<number, null>(
      (context: IAutoMovieMotionHumanActionContext): IAutoMovieResult<number, IAutoMovieMotionError, null> => {
        const tempo: number = context.tempo ?? 1;
        tempos.push(tempo);
        const needs: number = required(tempo);
        if (had(tempo) >= needs - 1e-12) return { success: true, value: tempo };
        return {
          success: false,
          value: null,
          errors: [toHumanMotionError({
            kind: "reach",
            axis: "duration",
            value: had(tempo),
            feasible: { kind: "range", minimum: needs, maximum: null, unit: "s" },
            reason: "the hand cannot arrive in time",
            fix: "give the action more time",
          })],
        };
      },
    );
    const result = paced(motionActionContext(body, {})).motion;
    if (result.success) return { tempos, outcome: result.value };
    assert.equal(result.value, null);
    return { tempos, outcome: result.errors[0]! };
  }

  /** Whether the paced time scales are `expected`, each within rounding. */
  function stepped(tempos: readonly number[], expected: readonly number[]): boolean {
    return (
      tempos.length === expected.length &&
      tempos.every((tempo: number, i: number): boolean => nclose(tempo, expected[i]!, 1e-12))
    );
  }

  test("slows a span its action's time stretches whole by the factor its refusal names", async () => {
    const { tempos, outcome } = await pace((tempo: number): number => 0.4 * tempo);
    assert.ok(stepped(tempos, [1, 1.5]), `one preparation more, 0.6 / 0.4 times slower: ${tempos}`);
    assert.ok(typeof outcome === "number" && nclose(outcome, 1.5, 1e-12), "met at that time");
  });

  test("steps a span held at one end to the time the secant through its two refusals gives", async () => {
    // 0.1 s fixed and 0.2 s per unit of time scale: 0.3 s at the first time,
    // 0.5 s at twice it, and 0.6 s at (0.6 - 0.1) / 0.2 = 2.5 times it, later
    // than the second refusal's own factor, 2 x 0.6 / 0.5 = 2.4.
    const { tempos, outcome } = await pace((tempo: number): number => 0.1 + 0.2 * tempo);
    assert.ok(stepped(tempos, [1, 2, 2.5]), `the factor, then the secant: ${tempos}`);
    assert.ok(typeof outcome === "number" && nclose(outcome, 2.5, 1e-12), "met at the secant's time");
  });

  test("closes the remaining deficit when the replanned path also takes longer", async (): Promise<void> => {
    // The first trial grows from 0.4 to 0.6 seconds, but the new path
    // needs 0.625. The two lines meet at 0.4t = 0.55 + 0.05t.
    const { tempos, outcome }: IPaceTrial = await pace(
      (tempo: number): number => 0.4 * tempo,
      (tempo: number): number => 0.55 + 0.05 * tempo,
    );
    assert.ok(stepped(tempos, [1, 1.5, 11 / 7]));
    assert.ok(typeof outcome === "number" && nclose(outcome, 11 / 7, 1e-12));
  });

  test("a fixed dwell cannot absorb a replanned transport's remaining deficit", async (): Promise<void> => {
    // One second of dwell stays fixed. At 4/3 tempo the changed route
    // still needs 0.3 s, paid by the two moving seconds per tempo unit.
    const { tempos, outcome }: IPaceTrial = await pace(
      (tempo: number): number => 1 + 2 * tempo,
      (tempo: number): number => 4 - 0.1 * (tempo - 1),
    );
    const target: number = 4 / 3 + 0.3 / 2;
    assert.ok(stepped(tempos, [1, 4 / 3, target]));
    assert.ok(typeof outcome === "number" && nclose(outcome, target, 1e-12));
  });

  test("uses the refusing group's own transport clock on the first replan", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const tempos: number[] = [];
    const prepare: ReturnType<typeof preparePaceHumanMotion<number, null>> =
      preparePaceHumanMotion<number, null>((context: IAutoMovieMotionHumanActionContext): IAutoMovieResult<number, IAutoMovieMotionError, null> => {
        const tempo: number = context.tempo ?? 1;
        tempos.push(tempo);
        const end: number = 3 * tempo + 1;
        if (end >= 4.25) return { success: true, value: end };
        const error: IAutoMovieMotionError = toHumanMotionError({
          kind: "reach", axis: "duration", value: end,
          feasible: { kind: "range", minimum: 4.25, maximum: null, unit: "s" },
          reason: "the hand needs another quarter second",
          fix: "lengthen the moving phases",
        });
        const handover: IAutoMovieMotionHumanActionContext["handover"] = context.handover;
        assert.ok(handover && HUMAN_ARM_PREPARATION_ABORT in handover);
        const report: unknown = handover[HUMAN_ARM_PREPARATION_ABORT];
        assert.ok(typeof report === "function");
        handover.last.push({
          group: "0:right",
          span: { start: 0, ready: tempo, relax: tempo + 1, end },
          state: { times: [0, end], x: [], penalty: 0 },
        });
        report("0:right", error, true);
        return { success: false, value: null, errors: [error] };
      });
    const result: ReturnType<typeof prepare> = prepare(motionActionContext(body, {}));
    assert.ok(result.motion.success);
    assert.ok(stepped(tempos, [1, 13 / 12]));
  });

  test("reports non-moving endpoints when the supplied span stays fixed through the trial tempos", async () => {
    // A stroke pinned to speech at both ends keeps its span however slow the
    // action runs: 1.5 times slower at each refusal until the replans run out.
    const { tempos, outcome } = await pace((): number => 0.4);
    assert.ok(stepped(tempos, [1, 1.5, 2.25]), `two replans by the factor: ${tempos}`);
    assert.ok(
      typeof outcome !== "number" &&
        outcome.kind === "reach" &&
        outcome.axis === "duration" &&
        typeof outcome.value === "number" &&
        nclose(outcome.value, 2.25 * 1.5, 1e-12) &&
        outcome.feasible === null,
      "refused with the whole time the last refusal names",
    );
    assert.equal(outcome.source?.value, 0.4);
    assert.ok(outcome.reason.endsWith(tempos.map(
      (tempo: number): string => `tempo ${tempo}, had 0.4 s, needed 0.6 s`,
    ).join(" then ")));
  });

  test("uses measured factors when the secant predicts a distant time", async () => {
    // A span that grows 0.01 s per unit of time scale grows 0.005 s between
    // the first two preparations, a sixth of a frame: the secant through them
    // would put the need at 1.5 + 0.195 x 0.5 / 0.005 = 21 times the time.
    const had = (tempo: number): number => 0.4 + 0.01 * (tempo - 1);
    const { tempos, outcome } = await pace(had);
    const third: number = 1.5 * (0.6 / had(1.5));
    assert.ok(stepped(tempos, [1, 1.5, third]), `the factor alone at each refusal: ${tempos}`);
    assert.ok(
      typeof outcome !== "number" &&
        outcome.axis === "duration" &&
        typeof outcome.value === "number" &&
        nclose(outcome.value, third * (0.6 / had(third)), 1e-12) &&
        outcome.feasible === null,
      "refused with the whole time, not prepared at the secant's",
    );
  });

  test("does not send a nearly fixed cue span to an unrepresentable arm frame grid", async () => {
    const had = (tempo: number): number => 0.4 + 2 ** -42 * (tempo - 1);
    const second: number = 0.6 / had(1);
    const extrapolated: number =
      second + (0.6 - had(second)) * (second - 1) / (had(second) - had(1));
    // A standard frame grid for the extrapolated clock would exceed the
    // JavaScript array limit even at only one point per second.
    assert.ok(extrapolated > 2 ** 32 - 1);
    const { tempos, outcome } = await pace(had);
    const third: number = second * (0.6 / had(second));
    assert.ok(stepped(tempos, [1, second, third]));
    assert.ok(typeof outcome !== "number" && outcome.axis === "duration");
    assert.equal(outcome.feasible, null);
  });

  test("preserves a refusal from a group that cannot move its clock", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const error: IAutoMovieMotionError = toHumanMotionError({
      kind: "reach",
      axis: "duration",
      value: 0.2,
      feasible: { kind: "range", minimum: 0.4, maximum: null, unit: "s" },
      reason: "the two authored cues leave too little travel time",
      fix: "move one of the cues or shorten the hand path",
    });
    let calls: number = 0;
    const prepare = preparePaceHumanMotion((context: IAutoMovieMotionHumanActionContext) => {
      ++calls;
      const handover = context.handover;
      if (handover === undefined || !(HUMAN_ARM_PREPARATION_ABORT in handover))
        throw new Error("The pace attempt must own the arm-group channel.");
      const marker = handover[HUMAN_ARM_PREPARATION_ABORT];
      if (typeof marker === "function") marker("left#0", error, false);
      return { success: false, value: null, errors: [error] };
    });
    const result = prepare(motionActionContext(body, {})).motion;
    assert.equal(result.success, false);
    assert.equal(result.value, null);
    assert.equal(result.errors[0], error);
    assert.equal(calls, 1);
  });

  test("retains only the warning measured by the realized paced preparation", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const notices: unknown[] = [];
    const prepare = preparePaceHumanMotion<number, null>((context) => {
      const tempo: number = context.tempo ?? 1;
      context.notice?.(toHumanMotionError({
        kind: "reach", axis: "avoid.clearance", value: tempo,
        reason: "the route meets a marked obstacle",
        fix: "move the crossing behind the other route",
      }, tempo, { x: 0, y: 0, z: tempo }, "warning"));
      if (tempo === 1)
        return { success: false, value: null, errors: [toHumanMotionError({
          kind: "reach", axis: "duration", value: 1,
          feasible: { kind: "range", minimum: 2, maximum: null, unit: "s" },
          reason: "the hand takes two seconds to reach the mark",
          fix: "give the action more time",
        })] };
      return { success: true, value: tempo };
    });
    const result = prepare({
      ...motionActionContext(body, {}),
      notice: (finding): void => { notices.push([finding.value, finding.location]); },
    });
    assert.ok(result.motion.success);
    assert.equal(result.motion.value, 2);
    assert.deepEqual(notices, [[2, { filmTime: 2, point: { x: 0, y: 0, z: 2 } }]]);
  });

  test("stops immediately when a floating-point factor cannot advance tempo", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    let calls: number = 0;
    const baseTempo: number = Number.MIN_VALUE;
    const prepare = preparePaceHumanMotion<number, null>(() => {
      ++calls;
      return {
        success: false,
        value: null,
        errors: [toHumanMotionError({
          kind: "reach",
          axis: "duration",
          value: 1,
          feasible: { kind: "range", minimum: 1 + Number.EPSILON, maximum: null, unit: "s" },
          reason: "the hand cannot arrive in time",
          fix: "give the action more time",
        })],
      };
    });
    const result = prepare({ ...motionActionContext(body, {}), tempo: baseTempo }).motion;
    assert.equal(result.success, false);
    assert.equal(calls, 1, "unchanged tempo must not trigger identical retries");
  });
});

/** Tempos examined and the final result of a pace trial. */
interface IPaceTrial {
  tempos: number[];
  outcome: number | IAutoMovieMotionError;
}
