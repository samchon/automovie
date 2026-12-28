import assert from "node:assert/strict";
import { test } from "vitest";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { mendableSpans } from "../span-correcting/mendableSpans";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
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

test.each([2, 4])("Certify incompatible rigid floor supports without repeated subdivision for %i pairs", (count) => {
  const scale = 1629.4 / 1695;
  const bounded = { type: "bounded", least: -50, most: 50 } as const;
  const scenario = (height: number) => {
    const bodies = Array.from({ length: count }, (_, index) => ({
      rig: createBlockRig({
        id: `trunk${index}`, mass: 1, half: { x: 0.05, y: 0.1, z: 0.1 },
        sites: [
          { id: "seat", frame: TRIAL_ORIGIN },
          { id: "back", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: height, z: -0.06 * scale } } },
        ],
      }),
    }));
    const problem = stateProblem(askPose(stateBodies({
      bodies, tolerance: { distance: 0.001, time: 0.001, angle: 0.5 },
      statements: bodies.flatMap(({ rig }, i) => [
        wishFrame({ id: `seat${i}`, of: onBody(rig.id, "seat"), hold: { y: 0, turnX: bounded, turnZ: bounded } }),
        wishFrame({ id: `back${i}`, of: onBody(rig.id, "back"), hold: { y: 0 } }),
      ]),
    })));
    const state = readState(problem, problem.props.near);
    return { problem, state };
  };
  const near = scenario(0.002);
  assert.deepEqual(proveMisses(near.problem, near.state), []);
  const { problem, state } = scenario(0.19 * scale);
  assert.deepEqual(proveMisses(problem, state, "individual"), []);
  const proofs = proveMisses(problem, state);
  assert.equal(proofs.length, count);
  for (const proof of proofs) {
    assert.deepEqual(proof.rows.map(({ part }) => part), ["y", "turnX", "turnZ", "y"]);
    assert.equal(new Set(proof.rows.map(({ statement }) => statement)).size, 2);
    assert.ok(proof.remains.value > 0.0015 && proof.remains.value < 0.0018);
  }
  const answers = answerPose(problem, state, "rounds");
  const misses = answers.filter(({ outcome }) => outcome.type !== "met");
  assert.equal(misses.length, count);
  assert.ok(misses.every(({ together, outcome }) => together && outcome.type === "impossible"));
  const { near: pose, part } = problem.props;
  const targets = [0, 1].map((second) => ({
    second, knot: {
      second, pose, asked: [part],
      parts: [{ pose, limits: [], rounds: 0, stopped: "settled" as const, eased: true, answers }],
    },
  }));
  const violations = misses.map(({ statement }, body) => ({
    of: { type: "statement" as const, statement: problem.props.staging.statements[statement]!.address },
    statement, bodies: Int32Array.of(body), worst: 0.5, interval: { start: 0, end: 1 },
    remains: { value: 0.0017, unit: "m" as const },
  }));
  const spans = [{
    interval: { start: 0, end: 1 }, violated: { start: 0, end: 1 }, worst: 0.5, seconds: Float64Array.of(0.5),
    statements: part.statements, violations: Int32Array.from(violations.keys()), unknowns: part.unknowns,
  }];
  const reopen = (value: number) => mendableSpans(spans, violations.map((one) => ({
    ...one, remains: { ...one.remains, value },
  })), { masses: [] }, targets, problem.props.staging.staging.tolerance);
  assert.deepEqual(reopen(0.0017), []);
  assert.deepEqual(reopen(0.1), spans);
});

test("a hinge can carry the upper point to the floor independently of the first", () => {
  const rig = drawChain("two", [{ length: 0.19 }], { sites: [{
    id: "seat", on: { type: "link", id: "base", frame: TRIAL_ORIGIN }, surface: { type: "point" },
  }] });
  const problem = stateProblem(askPose(stateBodies({
    bodies: [{ rig }],
    statements: [
      wishFrame({ id: "low", of: onBody("two", "seat"), hold: { y: 0, turnX: 0, turnZ: 0 } }),
      wishFrame({ id: "high", of: onBody("two", "tip"), hold: { y: 0 } }),
    ],
  })));
  const state = readState(problem, problem.props.near);
  assert.deepEqual(proveMisses(problem, state), []);
  assert.ok(answerPose(problem, state, "rounds").some(({ outcome }) => outcome.type === "undecided"));
});

test("the facing turn of two surface contacts cancels the inverted lower frame", () => {
  const facing = { x: 1, y: 0, z: 0, w: 0 };
  const rig = createBlockRig({
    id: "rigid", mass: 1, half: { x: 0.05, y: 0.1, z: 0.1 },
    sites: [
      { id: "seat", frame: { ...TRIAL_ORIGIN, rotation: facing } },
      { id: "back", frame: { position: { x: 0, y: 0.19, z: -0.06 }, rotation: facing } },
    ],
  });
  const bounded = { type: "bounded", least: -50, most: 50 } as const;
  const open = { type: "open" } as const;
  const problem = stateProblem(askPose(stateBodies({
    bodies: [{ rig: GROUND_RIG, fixed: true }, { rig }],
    tolerance: { distance: 0.001, time: 0.001, angle: 0.5 },
    statements: ["back", "seat"].map((id) => ({
      type: "relation", id, meet: "surfaces", during: spanOf(atMoment("start")),
      a: onBody("ground", "top"), b: onBody("rigid", id),
      hold: { x: open, z: open, turnX: bounded, turnZ: bounded, turnY: open },
    })),
  })));
  const state = readState(problem, problem.props.near);
  assert.equal(proveMisses(problem, state).length, 1);
});

test.each([[8, false], [16, false], [8, true], [16, true]] as const)("group %i nearest wishes once per rank with common rank %s", (size, common) => {
  const problem = stateProblem(askPose(stateBodies({
    bodies: [{ rig: GROUND_RIG, fixed: true }],
    statements: Array.from({ length: size }, (_, i) => wishFrame({
      id: `tilt${i}`, of: onBody("ground", "top"), hold: { turnX: i + 1 }, ...(common && { rank: 1 }),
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
  const answers = answerPose(problem, { ...state, rows }, "settled");
  assert.equal(answers.length, size);
  assert.deepEqual(answers.map(({ statement }) => statement), problem.statements);
  for (const [i, { outcome }] of answers.entries()) {
    assert.equal(outcome.type, "nearest");
    assert.ok(Math.abs(outcome.remains.value - (i + 1)) < 1e-12);
  }
  assert.ok(reads <= 4 * size, `${reads} statement reads`);
});
