import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { resolveScoreGraceTiming } from "./resolveScoreGraceTiming";

/**
 * Synthetic nonmusical arithmetic harness verifying Film's grace-timing policy
 * contract against Exchange's explicit-refusal and source-order diagnostic rules.
 */
interface ISyntheticStep {
  readonly id: string;
  readonly explicit?: {
    readonly kind: "steal-previous" | "steal-following" | "make-time";
    readonly value: number;
  };
  readonly context: resolveScoreGraceTiming.IContext;
}

function runSyntheticGraceRun(
  steps: readonly ISyntheticStep[],
  policy?: (
    ctx: resolveScoreGraceTiming.IContext,
  ) => resolveScoreGraceTiming.IDecision | null,
): {
  readonly resolved: readonly {
    readonly id: string;
    readonly placement: "before" | "on";
    readonly duration: number;
  }[];
  readonly diagnostics: readonly string[];
  readonly policyCalls: readonly string[];
} {
  const resolved: {
    readonly id: string;
    readonly placement: "before" | "on";
    readonly duration: number;
  }[] = [];
  const diagnostics: string[] = [];
  const policyCalls: string[] = [];

  for (const step of steps) {
    if (step.explicit !== undefined) {
      const { kind, value } = step.explicit;
      if (!(value > 0) || value === Infinity) {
        diagnostics.push(`${step.id}:refused-invalid-${kind}`);
        continue;
      }
      if (kind === "steal-previous") {
        if (step.context.previousDuration <= 0) {
          diagnostics.push(`${step.id}:refused-no-previous`);
          continue;
        }
        const length: number = (step.context.previousDuration / 100) * value;
        if (!(length > 0) || length === Infinity) {
          diagnostics.push(`${step.id}:refused-overflow`);
          continue;
        }
        resolved.push({ id: step.id, placement: "before", duration: length });
        continue;
      }
      if (kind === "steal-following") {
        if (step.context.followingDuration <= 0) {
          diagnostics.push(`${step.id}:refused-no-following`);
          continue;
        }
        const length: number = (step.context.followingDuration / 100) * value;
        if (!(length > 0) || length === Infinity) {
          diagnostics.push(`${step.id}:refused-overflow`);
          continue;
        }
        resolved.push({ id: step.id, placement: "on", duration: length });
        continue;
      }
      resolved.push({ id: step.id, placement: "on", duration: value });
      diagnostics.push(`${step.id}:adapted-make-time`);
      continue;
    }

    if (policy === undefined) {
      diagnostics.push(`${step.id}:omitted-no-policy`);
      continue;
    }
    policyCalls.push(step.id);
    const decision = policy(step.context);
    if (
      decision !== null &&
      decision.duration > 0 &&
      decision.duration < Infinity
    ) {
      resolved.push({
        id: step.id,
        placement: decision.placement,
        duration: decision.duration,
      });
      if (decision.reason !== undefined) {
        diagnostics.push(`${step.id}:${decision.reason}`);
      }
    } else {
      diagnostics.push(`${step.id}:omitted-unresolved`);
    }
  }
  return { resolved, diagnostics, policyCalls };
}

describe("resolveScoreGraceTiming", (): void => {
  test("resolves binary vs ternary unslashed shares and slashed/multi-step runs with exact arithmetic", (): void => {
    const base: resolveScoreGraceTiming.IContext = {
      ticks: 480,
      onset: 960,
      runLength: 1,
      slashed: false,
      previousDuration: 480,
      followingDuration: 480,
      freeBefore: 480,
      hasPreviousAtOnset: true,
      secondsPerQuarter: 0.5,
    };

    // Unslashed single step onto binary span (480) -> exact 1/2 = 240 on onset.
    assert.deepEqual(resolveScoreGraceTiming(base), {
      placement: "on",
      duration: 240,
    });

    // Unslashed single step onto ternary span (720) -> exact 2/3 = 480 on onset.
    assert.deepEqual(
      resolveScoreGraceTiming({ ...base, followingDuration: 720 }),
      { placement: "on", duration: 480 },
    );

    // Slashed step with explicit pace 0.5 s/unit and 480 ticks/unit -> 0.07/0.5 * 480 = 67.2 ticks before onset.
    const slashedBefore = resolveScoreGraceTiming({
      ...base,
      slashed: true,
    });
    assert.ok(slashedBefore !== null);
    assert.equal(slashedBefore.placement, "before");
    assert.ok(Math.abs(slashedBefore.duration - 67.2) < 1e-12);

    // Multi-step run (runLength = 4) capped within 50% of previousDuration (240 / 4 = 60 < 67.2).
    const multiRun = resolveScoreGraceTiming({
      ...base,
      runLength: 4,
      slashed: false,
      previousDuration: 480,
      freeBefore: 480,
      hasPreviousAtOnset: true,
    });
    assert.deepEqual(multiRun, { placement: "before", duration: 60 });

    // Free silence before onset (hasPreviousAtOnset = false) allows full freeBefore cap (200 / 4 = 50).
    const freeSilence = resolveScoreGraceTiming({
      ...base,
      runLength: 4,
      previousDuration: 0,
      freeBefore: 200,
      hasPreviousAtOnset: false,
    });
    assert.deepEqual(freeSilence, { placement: "before", duration: 50 });

    // No freeBefore -> falls back to stealing on onset from followingDuration (capped at 50% / runLength).
    const noPriorSpace = resolveScoreGraceTiming({
      ...base,
      slashed: true,
      previousDuration: 0,
      freeBefore: 0,
      hasPreviousAtOnset: false,
      followingDuration: 100,
    });
    assert.deepEqual(noPriorSpace, { placement: "on", duration: 50 });
  });

  test("never invents missing tempo and rejects overflowed finite inputs", (): void => {
    const missingPace: resolveScoreGraceTiming.IContext = {
      ticks: 480,
      onset: 960,
      runLength: 2,
      slashed: true,
      previousDuration: 480,
      followingDuration: 480,
      freeBefore: 480,
      hasPreviousAtOnset: true,
      secondsPerQuarter: null,
    };

    // Absent tempo without explicit fallback returns null (never guesses 0.5 s).
    assert.equal(resolveScoreGraceTiming(missingPace), null);

    // Explicit caller fallback resolves deterministically.
    const withFallback = resolveScoreGraceTiming(missingPace, {
      fallbackSecondsPerQuarter: 0.5,
    });
    assert.ok(withFallback !== null);
    assert.equal(withFallback.placement, "before");
    assert.ok(Math.abs(withFallback.duration - 67.2) < 1e-12);

    // Extreme finite inputs that overflow ticks/duration return null, never NaN or Infinity.
    assert.equal(
      resolveScoreGraceTiming({
        ...missingPace,
        ticks: Number.MAX_VALUE,
        secondsPerQuarter: 1e-308,
      }),
      null,
    );
    assert.equal(
      resolveScoreGraceTiming({
        ...missingPace,
        runLength: 1,
        slashed: false,
        followingDuration: 0,
        freeBefore: 0,
        secondsPerQuarter: 0.5,
      }),
      null,
    );
  });

  test("mixed run preserves explicit refusals without invoking policy and keeps exact source diagnostic order", (): void => {
    const common: resolveScoreGraceTiming.IContext = {
      ticks: 480,
      onset: 960,
      runLength: 5,
      slashed: true,
      previousDuration: 0,
      followingDuration: 480,
      freeBefore: 0,
      hasPreviousAtOnset: false,
      secondsPerQuarter: 0.5,
    };

    const steps: readonly ISyntheticStep[] = [
      // 1. Explicit steal-previous with no preceding span -> refused directly, policy NOT called.
      {
        id: "s1",
        explicit: { kind: "steal-previous", value: 25 },
        context: common,
      },
      // 2. Unstated slashed step with explicit pace -> policy resolves on following span.
      {
        id: "s2",
        context: common,
      },
      // 3. Explicit invalid negative steal-following -> refused directly, policy NOT called.
      {
        id: "s3",
        explicit: { kind: "steal-following", value: -10 },
        context: common,
      },
      // 4. Unstated slashed step with absent tempo -> policy returns null, ordered omission recorded.
      {
        id: "s4",
        context: { ...common, secondsPerQuarter: null },
      },
      // 5. Explicit make-time -> adapted directly with ordered diagnostic, policy NOT called.
      {
        id: "s5",
        explicit: { kind: "make-time", value: 30 },
        context: common,
      },
    ];

    const out = runSyntheticGraceRun(steps, (ctx) =>
      resolveScoreGraceTiming(ctx),
    );
    // Policy invoked ONLY for unstated steps s2 and s4.
    assert.deepEqual(out.policyCalls, ["s2", "s4"]);
    assert.deepEqual(
      out.resolved.map((r) => ({
        id: r.id,
        placement: r.placement,
        duration: r.duration,
      })),
      [
        { id: "s2", placement: "on", duration: 48 },
        { id: "s5", placement: "on", duration: 30 },
      ],
    );
    // Exact source-order diagnostics preserved across explicit refusals, policy omission, and adaptation.
    assert.deepEqual(out.diagnostics, [
      "s1:refused-no-previous",
      "s3:refused-invalid-steal-following",
      "s4:omitted-unresolved",
      "s5:adapted-make-time",
    ]);
  });
});
