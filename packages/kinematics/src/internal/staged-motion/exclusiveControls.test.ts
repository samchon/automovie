import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { exclusiveControls } from "./exclusiveControls";

/** Build a piecewise-constant scalar curve from `(time, value)` holds. */
function stepCurve(
  segments: readonly (readonly [start: number, end: number, value: number])[],
): IAutoMovieStagedCurve {
  const times = new Float64Array(segments.length + 1);
  const coefficients = new Float64Array(segments.length * 4);
  for (let i = 0; i < segments.length; ++i) {
    const [start, end, value] = segments[i]!;
    times[i] = start;
    times[i + 1] = end;
    coefficients[4 * i] = value;
  }
  return { kind: "scalar", width: 1, times, coefficients };
}

describe("B10 exclusive control limits", (): void => {
  const airlockLimit: IAutoMovieEnvironmentControlLimit = {
    id: "airlock",
    maxActive: 1,
    members: [
      { thing: ["airlock", "outer"], control: "open", active: [10, 90] },
      { thing: ["airlock", "inner"], control: "open", active: [10, 90] },
    ],
  };

  test("reports two gates open at once", (): void => {
    // 1. Valid airlock states: (0, 0), (90, 0), (0, 90) produce zero findings.
    for (const [outer, inner] of [[0, 0], [90, 0], [0, 90]] as const) {
      const ok = exclusiveControls({
        limits: [airlockLimit],
        interval: { start: 0, end: 5 },
        read: (member) => (member.thing[1] === "outer" ? outer : inner),
      });
      assert.deepEqual(ok.breaches, []);
      assert.deepEqual(ok.unresolved, []);
    }

    // 2. Both gates open from second 3 to 4 yields one exact [3, 4] breach without mutating curves.
    const outerCurve = stepCurve([[0, 2, 90], [2, 3, 0], [3, 4, 90], [4, 5, 0]]);
    const innerCurve = stepCurve([[0, 3, 0], [3, 5, 90]]);
    const outerBefore = Float64Array.from(outerCurve.coefficients);
    const innerBefore = Float64Array.from(innerCurve.coefficients);

    const breach = exclusiveControls({
      limits: [airlockLimit],
      interval: { start: 0, end: 5 },
      read: (member) => (member.thing[1] === "outer" ? outerCurve : innerCurve),
    });
    assert.deepEqual(breach.unresolved, []);
    assert.equal(breach.breaches.length, 1);
    assert.equal(breach.breaches[0]!.limit, airlockLimit);
    assert.equal(breach.breaches[0]!.maxActive, 1);
    assert.deepEqual(breach.breaches[0]!.activeMembers, airlockLimit.members);
    assert.ok(Math.abs(breach.breaches[0]!.interval.start - 3) < 1e-9);
    assert.ok(Math.abs(breach.breaches[0]!.interval.end - 4) < 1e-9);
    // Rule never moves either gate.
    assert.deepEqual(outerCurve.coefficients, outerBefore);
    assert.deepEqual(innerCurve.coefficients, innerBefore);

    // 3. Exact handoff at second 3 (outer active [0, 3], inner active [3, 5]) gives zero breaches.
    const handoff = exclusiveControls({
      limits: [airlockLimit],
      interval: { start: 0, end: 5 },
      read: (member) =>
        member.thing[1] === "outer"
          ? stepCurve([[0, 3, 90], [3, 5, 0]])
          : stepCurve([[0, 3, 0], [3, 5, 90]]),
    });
    assert.deepEqual(handoff.breaches, []);
  });

  test("finds continuous cubic crossings between knots, checks multi-lever limits, and reports unresolved controls", (): void => {
    // Smooth quadratic/cubic arch on [0, 5] whose endpoints at t = 0 and t = 5 are both 0 (closed),
    // yet f(t) = 10 + 40*(t - 3)*(4 - t) = -470 + 280*t - 40*t^2 enters [10, 90] on exact [3, 4]!
    const archCurve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 5),
      coefficients: Float64Array.of(-470, 280, -40, 0),
    };
    const continuous = exclusiveControls({
      limits: [airlockLimit],
      interval: { start: 0, end: 5 },
      read: (member) => (member.thing[1] === "outer" ? archCurve : 45),
    });
    assert.equal(continuous.breaches.length, 1);
    assert.ok(Math.abs(continuous.breaches[0]!.interval.start - 3) < 1e-9);
    assert.ok(Math.abs(continuous.breaches[0]!.interval.end - 4) < 1e-9);

    // Second use: signal box with 3 levers, at most 2 active at once.
    const signalBox: IAutoMovieEnvironmentControlLimit = {
      id: "signal-box",
      maxActive: 2,
      members: [
        { thing: ["box", "lever-1"], control: "pull", active: [0.5, 1] },
        { thing: ["box", "lever-2"], control: "pull", active: [0.5, 1] },
        { thing: ["box", "lever-3"], control: "pull", active: [0.5, 1] },
      ],
    };
    const boxResult = exclusiveControls({
      limits: [signalBox],
      interval: { start: 0, end: 6 },
      read: (member) => {
        if (member.thing[1] === "lever-1") return stepCurve([[0, 6, 1]]);
        if (member.thing[1] === "lever-2") return stepCurve([[0, 2, 0], [2, 5, 1], [5, 6, 0]]);
        return stepCurve([[0, 3, 0], [3, 4, 1], [4, 6, 0]]);
      },
    });
    assert.equal(boxResult.breaches.length, 1);
    assert.deepEqual(boxResult.breaches[0]!.interval, { start: 3, end: 4 });
    assert.equal(boxResult.breaches[0]!.activeMembers.length, 3);

    // Single-instant check (start === end) reports simultaneous active pose directly.
    const instant = exclusiveControls({
      limits: [airlockLimit],
      interval: { start: 2, end: 2 },
      read: () => 45,
    });
    assert.equal(instant.breaches.length, 1);
    assert.deepEqual(instant.breaches[0]!.interval, { start: 2, end: 2 });

    // Unresolved control is reported without suppressing sibling checks.
    const missing = exclusiveControls({
      limits: [airlockLimit],
      interval: { start: 0, end: 5 },
      read: (member) => (member.thing[1] === "outer" ? null : 45),
    });
    assert.deepEqual(missing.breaches, []);
    assert.equal(missing.unresolved.length, 1);
    assert.equal(missing.unresolved[0]!.member, airlockLimit.members[0]);
  });

  test("does zero work without limits and scales linearly while caching shared controls", (): void => {
    let emptyReads = 0;
    const empty = exclusiveControls({
      limits: [],
      interval: { start: 0, end: 10 },
      read: () => {
        ++emptyReads;
        return 0;
      },
    });
    assert.equal(emptyReads, 0);
    assert.deepEqual(empty, { breaches: [], unresolved: [] });

    const measure = (count: number): { readonly reads: number; readonly breaches: number } => {
      let reads = 0;
      const sharedMember: IAutoMovieEnvironmentControlLimit.IMember = {
        thing: ["hall", "shared-gate"],
        control: "open",
        active: [10, 90],
      };
      const limits: IAutoMovieEnvironmentControlLimit[] = Array.from({ length: count }, (_, i) => ({
        id: `limit-${i}`,
        maxActive: 1,
        members: [
          sharedMember,
          { thing: ["hall", `gate-${i}`], control: "open", active: [10, 90] },
        ],
      }));
      const res = exclusiveControls({
        limits,
        interval: { start: 0, end: 5 },
        read: (member) => {
          ++reads;
          return member.thing[1] === "shared-gate"
            ? stepCurve([[0, 5, 90]])
            : stepCurve([[0, 3, 0], [3, 4, 90], [4, 5, 0]]);
        },
      });
      return { reads, breaches: res.breaches.length };
    };
    const n4 = measure(4);
    const n8 = measure(8);
    // Shared member is read once across all N limits, so total reads === N + 1.
    assert.equal(n4.reads, 5);
    assert.equal(n8.reads, 9);
    assert.equal(n4.breaches, 4);
    assert.equal(n8.breaches, 8);
  });
});
