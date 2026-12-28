import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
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
