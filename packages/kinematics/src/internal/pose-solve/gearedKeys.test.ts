import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { beginPose } from "./beginPose";
import { keyedDrive } from "./keyedDrive";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";
import { solvePose } from "./solvePose";

for (const periodic of [false, true])
  test.each([3, -3, 6, -6])(`a geared key takes a bounded solve across %i turns with a ${periodic ? "repeated table" : "constant factor"}`, (turns) => {
    const ratio = 17 / 3;
    const rig = drawChain("drive", [1, 2].map(() => ({ length: 0.25, freedom: { range: null } })), {
      couplings: [{
        type: "sum", id: "gears", range: { least: 0, most: 0 },
        terms: [
          { coordinate: { of: "joint-2" }, factor: 1 },
          {
            coordinate: { of: "joint-1" }, factor: periodic ? -1 : -ratio,
            ...(periodic && { table: {
              repeats: true as const, rows: [{ at: 0, value: 0 }, { at: 360, value: 360 * ratio }],
            } }),
          },
        ],
      }],
    });
    const value = 360 * turns;
    const scene = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [{
        type: "keys", id: "wind", body: rig.id, pace: { type: "keyed" },
        keys: ["start", "last"].map((id) => ({
          at: { type: "instant", id }, values: [{ of: "joint-1", value }],
        })),
      }],
    });
    const answer = acceptStaged(solvePose(askPose(scene)));
    const [leader, follower] = answer.pose.bodies[0]!.values;
    assert.ok(Math.abs(leader! - value) < 0.001, String(leader));
    assert.ok(Math.abs(follower! - ratio * value) < 0.001, String(follower));
    assert.ok(answer.rounds <= 3, String(answer.rounds));
  });

test.each([8, 16])("one key sets a shaft and %i links past their table corners in one round", (count) => {
  const rig = drawChain("drive", Array.from({ length: count + 2 }, () =>
    ({ length: 0.25, freedom: { range: null } })), {
    couplings: [
      {
        type: "sum", id: "shaft", range: { least: 0, most: 0 },
        terms: [
          { coordinate: { of: "joint-1" }, factor: 1 },
          { coordinate: { of: "joint-2" }, factor: -1 },
        ],
      },
      ...Array.from({ length: count }, (_, i) => ({
        type: "table" as const, id: "link" + i, leader: { of: "joint-2" }, follower: { of: "joint-" + (i + 3) },
        repeats: true as const,
        rows: [{ leader: 0, follower: 0 }, { leader: 120, follower: i + 1 }, { leader: 360, follower: 0 }],
      })),
    ],
  });
  const scene = stateBodies({
    bodies: [{ rig, fixed: true }],
    statements: [{
      type: "keys", id: "wind", body: rig.id, pace: { type: "keyed" },
      keys: ["start", "last"].map((id) => ({
        at: { type: "instant", id }, values: [{ of: "joint-1", value: 240 }],
      })),
    }],
  });
  const answer = acceptStaged(solvePose(askPose(scene)));
  const values = answer.pose.bodies[0]!.values;
  assert.equal(answer.rounds, 1);
  assert.ok(Math.abs(values[0]! - 240) < 1e-9 && Math.abs(values[1]! - 240) < 1e-9);
  for (let i = 0; i < count; ++i)
    assert.ok(Math.abs(values[2 + i]! - (i + 1) / 2) < 1e-9);
});

test.each([16, 32])("one key determines %i affine links in either order without balancing", (count) => {
  const couplings = Array.from({ length: count }, (_, i) => ({
    type: "sum" as const, id: "couple" + i, range: { least: 0, most: 0 },
    terms: [
      { coordinate: { of: "joint-" + (i + 1) }, factor: 1 },
      { coordinate: { of: "joint-" + (i + 2) }, factor: -1 },
    ],
  }));
  const make = (laws: typeof couplings) => {
    const rig = drawChain("train", Array.from({ length: count + 1 }, () =>
      ({ length: 0.125, freedom: { range: null } })), { couplings: laws });
    const scene = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [{
        type: "keys", id: "turn", body: rig.id, pace: { type: "keyed" },
        keys: ["start", "last"].map((id) => ({
          at: { type: "instant", id }, values: [{ of: "joint-1", value: 45 }],
        })),
      }],
    });
    const problem = stateProblem(askPose(scene));
    return { problem, start: readState(problem, beginPose(problem), undefined, true) };
  };
  const closing = {
    ...couplings[0]!, id: "conflict", range: { least: 10, most: 10 },
    terms: [couplings[0]!.terms[0]!, couplings[count - 1]!.terms[1]!],
  };
  for (const laws of [couplings.slice(1), [...couplings, closing]]) {
    const { problem, start } = make(laws);
    assert.equal(keyedDrive(problem, start), null);
  }
  let reads = 0;
  for (const laws of [[...couplings].reverse(), couplings]) {
    const { problem, start } = make(laws);
    const weights = new Proxy(start.ease.weights, {
      get(data, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        const value = Reflect.get(data, key, data);
        return typeof value === "function" ? value.bind(data) : value;
      },
    });
    const answer = tryDirect(problem, { ...start, ease: { ...start.ease, weights } }, 3);
    assert.ok(answer.state);
    assert.ok(answer.state.pose.bodies[0]!.values.every((v) => Math.abs(v - 45) < 1e-9));
    assert.deepEqual(answer.state.findings, []);
    assert.ok(answer.state.misses.every(({ most }) => most <= 1));
  }
  assert.equal(reads, 0, JSON.stringify({ count, reads }));
});
