import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsControlLimits } from "../../services/AutoMovieKinematicsControlLimits";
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
  test("counts slot visits across disjoint pulses", () => {
    const visits = [16, 32].map((n) => {
      const members = Array.from({ length: n }, (_, index): IAutoMovieEnvironmentControlLimit.IMember => ({
        thing: ["gate", String(index)], control: "open", active: [1, 1],
      }));
      let reads = 0;
      let slots = 0;
      const masks = new Proxy(Uint8Array, {
        construct(target, args) {
          const bytes = Reflect.construct(target, args) as Uint8Array;
          if (bytes.length !== n) return bytes;
          return new Proxy(bytes, {
            get(array, key) {
              if (typeof key === "string" && /^\d+$/.test(key)) ++slots;
              return Reflect.get(array, key, array);
            },
          });
        },
      });
      class CountedSet<T> extends Set<T> {
        public override has(key: T): boolean {
          if (typeof key === "number") ++slots;
          return super.has(key);
        }
        public override add(key: T): this {
          if (typeof key === "number") ++slots;
          return super.add(key);
        }
        public override delete(key: T): boolean {
          if (typeof key === "number") ++slots;
          return super.delete(key);
        }
      }
      vi.stubGlobal("Uint8Array", masks);
      vi.stubGlobal("Set", CountedSet);
      try {
        const result = AutoMovieKinematicsControlLimits.check({
          interval: { start: 0, end: 2 * n + 1 },
          limits: [{ id: "gates", maxActive: 1, members }],
          read(member) {
            ++reads;
            const start = 2 * Number(member.thing[1]) + 1;
            return stepCurve([[0, start, 0], [start, start + 1, 1], [start + 1, 2 * n + 1, 0]]);
          },
        });
        assert.deepEqual(result, { breaches: [], unresolved: [] });
        assert.equal(reads, n);
        return slots;
      } finally {
        vi.unstubAllGlobals();
      }
    });
    assert.ok(visits[0]! <= 8 * 16 && visits[1]! <= 8 * 32, JSON.stringify(visits));
  });

  test("a closed pulse, a new pulse and one isolated point report in declaration order", () => {
    const members = ["new", "point", "old"].map((id): IAutoMovieEnvironmentControlLimit.IMember => ({
      thing: ["gate", id], control: "open", active: [1, 2],
    }));
    const result = AutoMovieKinematicsControlLimits.check({
      limits: [{ id: "gates", maxActive: 1, members }], interval: { start: 0, end: 2 },
      read: (member) => ({
        kind: "scalar", width: 1, times: Float64Array.of(0, 2),
        coefficients: Float64Array.from(member === members[0] ? [0, 1, 0, 0]
          : member === members[1] ? [0, 2, -1, 0] : [2, -1, 0, 0]),
      }),
    });
    assert.deepEqual(result.breaches.map(({ interval, activeMembers }) => [interval, activeMembers]),
      [[{ start: 1, end: 1 }, members]]);
  });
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

  test("honors repeats.rise, terminal holds, exact inclusive instant touches, and true jump gaps", (): void => {
    const unitLimit: IAutoMovieEnvironmentControlLimit = {
      id: "unit-pair",
      maxActive: 1,
      members: [
        { thing: ["lock", "a"], control: "v", active: [1, 1] },
        { thing: ["lock", "b"], control: "v", active: [1, 1] },
      ],
    };

    // 1. repeats.rise: constant 0 on [0, 1) with count=2, rise=[1] is 0 on [0, 1) and 1 on [1, 2].
    const risingRepeat: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0),
      repeats: { count: 2, rise: Float64Array.of(1) },
    };
    const riseResult = exclusiveControls({
      limits: [unitLimit],
      interval: { start: 0, end: 2 },
      read: (m) => (m.thing[1] === "a" ? risingRepeat : 1),
    });
    assert.equal(riseResult.breaches.length, 1);
    assert.ok(Math.abs(riseResult.breaches[0]!.interval.start - 1) < 1e-12);
    assert.ok(Math.abs(riseResult.breaches[0]!.interval.end - 2) < 1e-12);

    // 2. terminal without repeat: constant 0 on [0, 1), terminal=[1] holds 1 at and past second 1.
    const withTerminal: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0),
      terminal: Float64Array.of(1),
    };
    const termResult = exclusiveControls({
      limits: [unitLimit],
      interval: { start: 0, end: 2 },
      read: (m) => (m.thing[1] === "a" ? withTerminal : 1),
    });
    assert.equal(termResult.breaches.length, 1);
    assert.ok(Math.abs(termResult.breaches[0]!.interval.start - 1) < 1e-12);
    assert.ok(Math.abs(termResult.breaches[0]!.interval.end - 2) < 1e-12);

    // 3. Exact inclusive boundary touch: A(t)=t and B(t)=1-t both active in [0.5, 1] meet ONLY at t=0.5.
    const meetLimit: IAutoMovieEnvironmentControlLimit = {
      id: "crossing-instant",
      maxActive: 1,
      members: [
        { thing: ["lock", "a"], control: "v", active: [0.5, 1] },
        { thing: ["lock", "b"], control: "v", active: [0.5, 1] },
      ],
    };
    const linearA: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 1, 0, 0),
    };
    const linearB: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(1, -1, 0, 0),
    };
    const meetResult = exclusiveControls({
      limits: [meetLimit],
      interval: { start: 0, end: 1 },
      read: (m) => (m.thing[1] === "a" ? linearA : linearB),
    });
    assert.equal(meetResult.breaches.length, 1);
    assert.ok(Math.abs(meetResult.breaches[0]!.interval.start - 0.5) < 1e-12);
    assert.ok(Math.abs(meetResult.breaches[0]!.interval.end - 0.5) < 1e-12);

    // 4. Isolated tangent touch: 1 - (t - 0.5)^2 = 0.75 + t - t^2 touches [1, 1] ONLY at t = 0.5.
    const tangentPeak: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0.75, 1, -1, 0),
    };
    const tangentResult = exclusiveControls({
      limits: [unitLimit],
      interval: { start: 0, end: 1 },
      read: (m) => (m.thing[1] === "a" ? tangentPeak : 1),
    });
    assert.equal(tangentResult.breaches.length, 1);
    assert.ok(Math.abs(tangentResult.breaches[0]!.interval.start - 0.5) < 1e-12);
    assert.ok(Math.abs(tangentResult.breaches[0]!.interval.end - 0.5) < 1e-12);

    // 5. Independent control: 0.999 - (t - 0.5)^2 stays strictly below [1, 1] -> zero breaches.
    const belowPeak: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0.749, 1, -1, 0),
    };
    const belowResult = exclusiveControls({
      limits: [unitLimit],
      interval: { start: 0, end: 1 },
      read: (m) => (m.thing[1] === "a" ? belowPeak : 1),
    });
    assert.deepEqual(belowResult.breaches, []);

    // 6. True jump gap: A jumps 1 -> 0 -> 1 across [0, 1), [1, 2), [2, 3], preserving two separate
    //    breaches [0, 1] (open at 1) and [2, 3], while right-sided cut at t=1 reads 0 (no overlap at 1).
    const jumpA = stepCurve([[0, 1, 1], [1, 2, 0], [2, 3, 1]]);
    const jumpB = stepCurve([[0, 3, 1]]);
    const jumpResult = exclusiveControls({
      limits: [unitLimit],
      interval: { start: 0, end: 3 },
      read: (m) => (m.thing[1] === "a" ? jumpA : jumpB),
    });
    assert.equal(jumpResult.breaches.length, 2);
    assert.deepEqual(jumpResult.breaches[0]!.interval, { start: 0, end: 1 });
    assert.deepEqual(jumpResult.breaches[1]!.interval, { start: 2, end: 3 });

    // 7. Right-sided jump handoff: A is [0, 1) (reads 0 at t=1) and B is [1, 2] (reads 1 at t=1) -> zero breaches.
    const handoffA = stepCurve([[0, 1, 1], [1, 2, 0]]);
    const handoffB = stepCurve([[0, 1, 0], [1, 2, 1]]);
    const handoffJump = exclusiveControls({
      limits: [unitLimit],
      interval: { start: 0, end: 2 },
      read: (m) => (m.thing[1] === "a" ? handoffA : handoffB),
    });
    assert.deepEqual(handoffJump.breaches, []);
  });
});
