import assert from "node:assert/strict";
import { test } from "vitest";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { answerPose } from "./answerPose";
import { proveMisses } from "./proveMisses";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

function arm() {
  return stateProblem(askPose(stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: true }],
    statements: [wishFrame({
      id: "far", of: onBody("arm", "tip"), hold: { x: 0, y: 0.9, z: 1.2 },
    })],
  })));
}

test("one 0.5 m proof covers the two missed axes of a 1.5 m target", () => {
  const problem = arm();
  const state = readState(problem, problem.props.near);
  const proofs = proveMisses(problem, state);
  assert.equal(proofs.length, 1);
  const proof = proofs[0]!;
  // The two half-metre bars span one metre. The proof allows one
  // trillionth of that length for rounding before claiming a miss.
  const reach = 1 + 1e-12;
  assert.deepEqual(proof.against.map(({ limit }) => limit), [{ value: reach, unit: "m" }]);
  assert.deepEqual(proof.remains, { value: 1.5 - reach, unit: "m" });
  assert.ok(Math.abs(proof.remains.value + (reach - 1) - 0.5) < 1e-12);
  const missed = answerPose(problem, state, "rounds").filter(({ outcome }) => outcome.type !== "met");
  assert.deepEqual(missed.map(({ part }) => part), ["y", "z"]);
  assert.ok(missed.every(({ outcome }) => outcome.type === "impossible"));
  assert.ok(missed.every(({ part }) => proof.rows.some((row) => row.part === part)));
});

test.each([8, 16])("group %i simultaneous rigid reach proofs in one row pass", (size) => {
  const problem = stateProblem(askPose(stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: true }],
    statements: Array.from({ length: size }, (_, index) => wishFrame({
      id: `far${index}`, of: onBody("arm", "tip"), hold: { x: 0, y: 0.9, z: 1.2 },
    })),
  })));
  const state = readState(problem, problem.props.near);
  let reads = 0;
  const rows = state.rows.map((rank) => rank.map((row) => ({
    ...row,
    get statement() {
      ++reads;
      return row.statement;
    },
  })));
  const proofs = proveMisses(problem, { ...state, rows });
  const counted = reads;
  assert.deepEqual(proofs.map(({ statement }) => statement), problem.statements);
  assert.equal(proofs.length, size);
  for (const proof of proofs) {
    assert.deepEqual(proof.rows.map(({ part }) => part), ["x", "y", "z"]);
    assert.equal(proof.remains.value, 1.5 - (1 + 1e-12));
  }
  assert.ok(counted <= rows.flat().length, `${counted} statement reads`);
});

test("a sum outside its range never proves an adjacent value impossible", () => {
  const problem = arm();
  const statement = problem.statements[0]!;
  const value = (least: number, ...indices: number[]): StatementAsk.IValue => ({
    use: { body: 0, coordinates: Int32Array.from(indices), shares: null },
    asked: { least, most: least, leastRate: 0, mostRate: 0 },
  });
  const single = value(10, 0);
  const sum = value(370, 0, 1);
  for (const values of [[single, sum], [sum, single]]) {
    const ask: StatementAsk = { type: "values", values, tolerance: { angle: 0.1, distance: 0.001 } };
    const ground = { ...problem.ground, asks: new Map([[statement, [ask]]]) };
    const next = { ...problem, ground };
    const state = readState(next, problem.props.near);
    const proofs = proveMisses(next, state);
    assert.equal(proofs.length, 1);
    assert.equal(proofs[0]!.rows[0]!.key, sum);
    assert.deepEqual(proofs[0]!.remains, { value: 30, unit: "deg" });
    const answers = answerPose(next, state, "rounds");
    assert.deepEqual(answers.map(({ outcome }) => outcome.type),
      values.map((key) => key === sum ? "impossible" : "undecided"));
  }
});
