import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { wishFrame } from "../test/wishFrame";
import type { IRateRow } from "./IRateRow";
import { answerSpeeds } from "./answerSpeeds";
import { rankRates } from "./rankRates";
import { stateProblem } from "./stateProblem";

test("each velocity component reads its slope once for both sides of its miss", (): void => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("link", [{ length: 1 }]), fixed: true }],
    statements: [wishFrame({
      id: "follow", of: { type: "body", body: "link", frame: "tip" }, hold: {},
      speed: { velocity: { linear: { x: 0, y: 0, z: 1 } }, speedTolerance: 0.01 },
    })],
  });
  const problem = stateProblem(askPose(stated));
  const speed = problem.speeds.find((one) => one.wished);
  assert.ok(speed);
  const weights = Float64Array.of(1);
  const rates = Float64Array.of(1);
  const wished: readonly IRateRow[] = [0, -0, 1].map((value) => ({
    change: Float64Array.of(value), least: value, most: value, weight: 1, sharpness: 0,
    statement: speed.statement, speed, behind: [null, null],
  }));
  let reads = 0;
  const counted = (row: IRateRow): IRateRow => ({ ...row, get change() { ++reads; return row.change; } });
  const met = answerSpeeds(problem, [wished.map(counted)], weights, rates);
  assert.equal(reads, 3);
  assert.equal(met[0]?.outcome.type, "met");
  assert.deepEqual(met, answerSpeeds(problem, [wished], weights, rates));
  const limit = { type: "limit", body: "link", part: "hinge", field: "speed", limit: { value: 1, unit: "deg/s" } } as const;
  const cap: IRateRow = { ...wished[2]!, speed: null, least: -Infinity, behind: [null, limit] };
  reads = 0;
  const ranked = rankRates([[counted(cap)]], weights, rates);
  // One read copies the equation and one computes its displacement.
  assert.equal(reads, 2);
  assert.deepEqual(ranked, rankRates([[cap]], weights, rates));
  let live = 0;
  let peak = 0;
  let operations = 0;
  let bytes = 0;
  const observed = rankRates([[cap]], weights, rates, null, {
    debit(resource, count = 1) {
      if (resource === "operations") operations += count;
      if (resource === "traversed") bytes += count;
    },
    reserve(size) {
      live += size;
      peak = Math.max(peak, live);
      return () => { live -= size; };
    },
  });
  assert.deepEqual(observed, ranked);
  assert.equal(live, 0);
  // One matrix entry, two bounds and one row weight. The borrowed centre and costs need no copies.
  assert.equal(peak, 4 * Float64Array.BYTES_PER_ELEMENT);
  assert.ok(operations > 1 && bytes > 32, "the ranked solve follows the copy and displacement product");
  assert.throws(() => rankRates([[cap]], weights, rates, null, {
    debit() { throw new Error("interrupted copy"); },
    reserve(size) {
      live += size;
      return () => { live -= size; };
    },
  }), /interrupted copy/);
  assert.equal(live, 0);
  const fast = [{ ...wished[2]!, least: 3, most: 3 }];
  const missed = answerSpeeds(problem, [[cap], fast], weights, rates);
  assert.deepEqual(missed[0]?.outcome, { type: "nearest", remains: { value: 0.02, unit: "m/s" }, against: [limit] });
  assert.deepEqual(problem.findings, []);
});

test("memoizes stronger row evaluations once across multiple missed speeds", (): void => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("link", [{ length: 1 }]), fixed: true }],
    statements: [
      wishFrame({
        id: "follow-a", of: { type: "body", body: "link", frame: "tip" }, hold: {},
        speed: { velocity: { linear: { x: 0, y: 0, z: 1 } }, speedTolerance: 0.01 },
      }),
      wishFrame({
        id: "follow-b", of: { type: "body", body: "link", frame: "tip" }, hold: {},
        speed: { velocity: { linear: { x: 0, y: 0, z: 2 } }, speedTolerance: 0.01 },
      }),
    ],
  });
  const problem = stateProblem(askPose(stated));
  const wishedSpeeds = problem.speeds.filter((one) => one.wished);
  assert.equal(wishedSpeeds.length, 2);
  const weights = Float64Array.of(1);
  const rates = Float64Array.of(1);
  const limit = { type: "limit", body: "link", part: "hinge", field: "speed", limit: { value: 1, unit: "deg/s" } } as const;
  let strongerReads: number = 0;
  const strongerRows: readonly IRateRow[] = Array.from({ length: 10 }, () => {
    const raw: Float64Array = Float64Array.of(1);
    return {
      get change(): Float64Array {
        ++strongerReads;
        return raw;
      },
      least: -Infinity,
      most: 1,
      weight: 1,
      sharpness: 0,
      statement: -1,
      speed: null,
      behind: [null, limit],
    };
  });
  const missedA: readonly IRateRow[] = [{
    change: Float64Array.of(1), least: 3, most: 3, weight: 1, sharpness: 0,
    statement: wishedSpeeds[0]!.statement, speed: wishedSpeeds[0]!, behind: [null, null],
  }];
  const missedB: readonly IRateRow[] = [{
    change: Float64Array.of(1), least: 4, most: 4, weight: 1, sharpness: 0,
    statement: wishedSpeeds[1]!.statement, speed: wishedSpeeds[1]!, behind: [null, null],
  }];
  const answers = answerSpeeds(problem, [strongerRows, missedA, missedB], weights, rates);
  assert.equal(answers.length, 2);
  assert.equal(answers[0]!.outcome.type, "nearest");
  assert.equal(answers[1]!.outcome.type, "nearest");
  // Positive control: old code re-evaluated valueOf + spread-copied every stronger row for each missed speed
  // (>= 2 * 2 * 10 = 40 reads). Memoized keep reads each stronger row's change exactly once (10 reads).
  assert.equal(strongerReads, 10);
});
