import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { readState } from "./readState";
import { rigRows } from "./rigRows";
import { stateProblem } from "./stateProblem";

test("one table reading gives the value and default slope while each direction still chooses its side", (): void => {
  const rig = drawChain("arm", [{ length: 1 }, { length: 1 }], {
    couplings: [{
      type: "table", id: "tendon", leader: { of: "joint-1" }, follower: { of: "joint-2" },
      rows: [{ leader: -170, follower: -85 }, { leader: 0, follower: 0 }, { leader: 170, follower: 34 }],
    }],
  });
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const problem = stateProblem(askPose(stated));
  const { scene } = readState(problem, stated.pose);
  const body = problem.bodies[0]!;
  const table = body.rig.couplings[0]!;
  assert.ok(table.type === "table");
  let reads = 0;
  const law = { ...table, get rows() { ++reads; return table.rows; } };
  const measured = { ...body, rig: { ...body.rig, couplings: [law] } };
  const rows = rigRows({ ...problem, bodies: [measured] }, scene, stated.pose, []);
  assert.equal(reads, 1);
  assert.equal(rows.length, 1);
  const row = rows[0]!;
  const scale = problem.freedoms[0]!.scale;
  const change = (slope: number) => Float64Array.of((-slope * scale) / row.tolerance, scale / row.tolerance);
  assert.ok(row.corner);
  assert.deepEqual(row.corner.columns, [1, 0]);
  assert.deepEqual({ ...row, corner: undefined, along: null }, {
    corner: undefined,
    statement: -1, pair: -1, part: null, weight: 1, along: null, rate: 0, drift: 0,
    unit: "deg", tolerance: row.tolerance, value: 0, lower: 0, upper: 0, change: change(0.5),
    limit: { type: "limit", body: "arm", part: "tendon", field: "rows", limit: { value: 0, unit: "deg" } },
  });
  assert.equal(row.along!(Float64Array.of(-1, 0)), null);
  assert.deepEqual(row.along!(Float64Array.of(1, 0)), change(0.2));
  assert.equal(reads, 3);
});

test("away from a corner a table row omits along and never re-reads the coupling table for rates", (): void => {
  const rig = drawChain("arm", [{ length: 1 }, { length: 1 }], {
    couplings: [{
      type: "table", id: "tendon", leader: { of: "joint-1" }, follower: { of: "joint-2" },
      rows: [{ leader: -170, follower: -85 }, { leader: 0, follower: 0 }, { leader: 170, follower: 34 }],
    }],
  });
  const stated = stateBodies({ bodies: [{ rig, fixed: true }], statements: [] });
  const problem = stateProblem(askPose(stated));
  const pose = {
    bodies: stated.pose.bodies.map((one) => ({
      ...one,
      values: Float64Array.of(50, 10),
      rates: Float64Array.of(2, 0.4),
    })),
  };
  const { scene } = readState(problem, pose);
  const body = problem.bodies[0]!;
  // Make joint-1 known so rigRows exercises the rates/drift branch as well.
  const partialBody = { ...body, columns: Int32Array.of(-1, 0) };
  const table = body.rig.couplings[0]!;
  assert.ok(table.type === "table");
  let reads = 0;
  const law = { ...table, get rows() { ++reads; return table.rows; } };
  const measured = { ...partialBody, rig: { ...body.rig, couplings: [law] } };
  const rows = rigRows({ ...problem, bodies: [measured] }, scene, pose, []);
  // Positive control: old code re-read table.rows for rates (reads === 2) and allocated a non-null `along` closure.
  assert.equal(reads, 1);
  assert.equal(rows.length, 1);
  const row = rows[0]!;
  assert.equal(row.corner, undefined);
  assert.equal(row.along, null);
  assert.ok(Math.abs(row.drift! - (-0.2 * 2) / row.tolerance) < 1e-12);
});
