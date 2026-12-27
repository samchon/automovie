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
  const fast = [{ ...wished[2]!, least: 3, most: 3 }];
  const missed = answerSpeeds(problem, [[cap], fast], weights, rates);
  assert.deepEqual(missed[0]?.outcome, { type: "nearest", remains: { value: 0.02, unit: "m/s" }, against: [limit] });
  assert.deepEqual(problem.findings, []);
});
