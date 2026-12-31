import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { refineCovered } from "./refineCovered";

/** Refine one span with a stated velocity and a stated bound, and count each second that is read. */
function refine(props: {
  readonly knots?: readonly number[];
  readonly velocity?: (second: number) => number;
  readonly jerk: refineCovered.IProps["jerk"];
  readonly distance: number;
  readonly time?: number;
  readonly stands?: boolean;
}): { readonly refined: refineCovered.IRefined; readonly reads: readonly number[] } {
  const velocity = props.velocity ?? ((): number => 1);
  const reads: number[] = [];
  const refined: refineCovered.IRefined = acceptStaged(refineCovered({
    knots: props.knots ?? [0, 1],
    stands: () => props.stands ?? false,
    read: (second) => {
      reads.push(second);
      return { success: true, value: { rate: [velocity(second), 0, 0], apart: 1 } };
    },
    jerk: props.jerk,
    tolerance: { distance: props.distance, time: props.time ?? 1e-6 },
  }));
  return { refined, reads };
}

/** Metres that all steps cover. */
function covered({ steps }: refineCovered.IRefined): number {
  const last = steps[steps.length - 1]!;
  return last.metres + ((last.speeds[0] + last.speeds[1]) / 2) * (last.end - last.start);
}

test("a reversal is not proven by its equal end speeds and is halved", () => {
  // The integral of |2t - 1| over [0, 1] is one half. Both end speeds are one.
  const { refined, reads } = refine({ velocity: (t) => 2 * t - 1, jerk: () => 0, distance: 1e-9 });
  assert.equal(refined.open, null);
  assert.equal(refined.steps.length, 2);
  assert.equal(covered(refined), 0.5);
  assert.equal(reads.length, 3);
});

test("spans are halved until the sum of their bounds is within the distance", () => {
  // With J = 12 and a constant velocity a span of h seconds is bounded by h^3, so n equal spans
  // add up to 1 / n^2 and eight of them meet 1 / 64.
  const { refined, reads } = refine({ jerk: () => 12, distance: 1 / 64 });
  assert.equal(refined.open, null);
  assert.equal(refined.steps.length, 8);
  assert.equal(covered(refined), 1);
  assert.equal(reads.length, 9);
});

test("a span at the time tolerance that misses its bound stays unresolved", () => {
  const { refined } = refine({ jerk: () => 12, distance: 1 / 4096, time: 0.25 });
  assert.equal(refined.steps.length, 4);
  assert.deepEqual(refined.open, { start: 0, end: 0.25, miss: 1 / 16, cause: "resolution" });
  assert.equal(covered(refined), 1);
});

test("a span with no binary64 second inside is not accepted unchecked", () => {
  const end: number = 1 + Number.EPSILON;
  const { refined, reads } = refine({
    knots: [1, end],
    velocity: (t) => (t === 1 ? 1 : -1),
    jerk: () => 0,
    distance: 1e-18,
    time: 1e-18,
  });
  assert.deepEqual(refined.open, { start: 1, end, miss: Number.EPSILON, cause: "resolution" });
  assert.equal(refined.steps.length, 1);
  assert.equal(reads.length, 2);
});

test("halving that does not lower the bound stops at once and keeps the smaller bound", () => {
  // J grows as h^-3, so every span has the same bound whatever its length.
  const { refined, reads } = refine({
    jerk: (start, end) => 12 / ((end - start) * (end - start) * (end - start)),
    distance: 0.5,
  });
  assert.deepEqual(refined.open, { start: 0, end: 1, miss: 1, cause: "stalled" });
  assert.equal(refined.steps.length, 1);
  assert.equal(reads.length, 3);
});

test("halving that gains but cannot reach the distance ends at the limit of spans", () => {
  const { refined, reads } = refine({ jerk: () => 12, distance: 1e-30, time: 1e-12 });
  assert.equal(refined.open?.cause, "limit");
  assert.equal(refined.steps.length, 131_072);
  assert.equal(reads.length, 131_073);
});

test("a velocity without a bound is halved by its middle readings and never proven", () => {
  // The second difference of t^2 over h is h^2 / 2, so the guide of a span is h^3 / 8.
  const { refined, reads } = refine({ velocity: (t) => t * t, jerk: () => null, distance: 1 / 64 });
  assert.equal(refined.open?.cause, "unbounded");
  assert.equal(refined.steps.length, 4);
  // Each middle reading serves the guide and the halving, so no second is read twice.
  assert.equal(reads.length, 9);
  assert.equal(new Set(reads).size, reads.length);
});

test("a bound that only shorter spans have is reached by halving", () => {
  const { refined, reads } = refine({
    jerk: (start, end) => (end - start > 0.25 ? Infinity : 0),
    distance: 1e-9,
  });
  assert.equal(refined.open, null);
  assert.equal(refined.steps.length, 4);
  assert.equal(reads.length, 5);
});

test("a span in which nothing moves is proven without a reading", () => {
  const { refined, reads } = refine({ stands: true, jerk: () => null, distance: 1e-9 });
  assert.equal(refined.open, null);
  assert.equal(covered(refined), 0);
  assert.equal(reads.length, 0);
});

test("two scales of velocity t^2 verify residual, work and time-floor exhaustion", () => {
  const velocity = (second: number): number => second * second;
  const exact = 1 / 3;
  for (const count of [8, 16]) {
    const distance = 1 / (4 * count * count);
    const fine = refine({ velocity, jerk: () => 2, distance, time: 1e-6 });
    assert.equal(fine.refined.open, null);
    assert.equal(fine.refined.steps.length, count);
    assert.ok(fine.reads.length <= count + 1, `reads=${fine.reads.length}`);
    const coveredFine = covered(fine.refined);
    const error = Math.abs(coveredFine - exact);
    assert.ok(error > 0 && error <= distance, `error=${error}, distance=${distance}`);
    // Time floor forcing exhaustion keeps the first interval, integral, error bound and work.
    const floor = refine({ velocity, jerk: () => 2, distance: 1 / (8 * count * count), time: 1 / count });
    assert.equal(floor.refined.open?.start, 0);
    assert.equal(floor.refined.open?.end, 1 / count);
    assert.equal(floor.refined.open?.cause, "resolution");
    assert.ok(Math.abs(floor.refined.open!.miss - 1 / (6 * count * count)) <= 1e-15);
    assert.equal(floor.refined.steps.length, count);
    assert.equal(floor.reads.length, count + 1);
    const coveredFloor = covered(floor.refined);
    assert.ok(Math.abs(coveredFloor - exact) <= floor.refined.open!.miss + 1e-15);
    assert.ok(Math.abs(floor.refined.open!.miss - Math.abs(coveredFloor - exact)) <= 1e-15);
  }
});
