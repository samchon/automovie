import { AutoMovieGeometryMeshReduction } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { AutoMovieCompilerCore } from "../../../core";
import { createJobTrial } from "../../job/createJobTrial";
import { TrialExhausted } from "../../job/TrialExhausted";
import type { IAutoMovieCompilerJobRequest } from "../../../session";
import { createDatabase } from "../../records/createDatabase";
import type { IWorkspaceContext } from "../../records/IWorkspaceContext";
import { RESERVE_COPY } from "../../records/RESERVE_COPY";
import { query } from "../../test/query";
import { read } from "../../test/read";

const block: IAutoMoviePartLeaf = {
  type: "leaf", element: {
    shape: { type: "box", width: 0.25, height: 0.5, depth: 0.125 },
    weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5,
  },
  ports: {
    base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    top: { frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
};

function mannequin(height = 0.5): IAutoMoviePartModel {
  return {
    type: "part-model", id: "jointed",
    root: { part: {
      type: "assembly", base: "base", wearerSurface: "end",
      uses: { base: { part: block }, end: { part: block } },
      joins: { pivot: { type: "hinge", from: { use: "base", name: "top" },
        to: { use: "end", name: "base" }, range: [0, 90] } },
      wearerRings: { waist: {
        points: [
          { x: -0.125, y: height, z: -0.0625 }, { x: 0.125, y: height, z: -0.0625 },
          { x: 0.125, y: height, z: 0.0625 }, { x: -0.125, y: height, z: 0.0625 },
        ],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 }, faces: [0, 1],
      } },
    } },
  };
}

function forward(trial: IAutoMovieCompilerJobRequest.ITrial, reserves: number[]): IAutoMovieCompilerJobRequest.ITrial {
  return {
    ...trial,
    reserve(bytes, kind) {
      reserves.push(bytes);
      return trial.reserve(bytes, kind);
    },
  };
}

test("provider allocations are reserved before allocation and released after the read", () => {
  const trial = createJobTrial();
  const reserves: number[] = [];
  using compiler = new AutoMovieCompilerCore({ trial: () => forward(trial, reserves) });
  using ordinary = new AutoMovieCompilerCore();
  const dressing: IAutoMovieDressing = { type: "dressing", id: "jointed-case", wearer: mannequin(), layers: [] };
  const carrier = compiler.model.product(dressing, { type: "wearer" });
  assert.ok(carrier.success && carrier.value.skin);
  const dressed = compiler.model.product(dressing, { type: "dressed" });
  assert.ok(dressed.success);
  assert.deepEqual(dressed, ordinary.model.product(dressing, { type: "dressed" }));
  const slots = 8 * (carrier.value.positions.length + carrier.value.indices.length);
  assert.ok(reserves.includes(slots), `missing dressed reserve ${slots} in ${reserves.join(",")}`);
  assert.ok(trial.usage().allocated >= slots);
  assert.ok(trial.usage().peak.live >= slots);
  assert.equal(trial.usage().live, 0);
  reserves.length = 0;
  using calls = vi.spyOn(AutoMovieGeometryMeshReduction, "reduce");
  const skin = compiler.model.product(dressing, { type: "wearerSkin", deviation: 0 });
  assert.ok(skin.success);
  assert.equal(calls.mock.calls.length, 1);
  const [positions, indices, deviation, work] = calls.mock.calls[0]!;
  assert.ok(work);
  assert.equal(deviation, 0);
  const vertices = positions.length / 3;
  const faces = indices.length / 3;
  // Two index lists, face heads, four vertex tables, counters, flags,
  // eleven quadric coefficients per vertex and three witness weights.
  const scratch = 4 * (7 * faces + 5 * vertices) + vertices + 8 * (11 * vertices + 3);
  const output = 8 * (vertices + indices.length);
  const first = reserves.indexOf(output);
  const temporary = reserves.indexOf(scratch, first + 1);
  assert.ok(first >= 0 && temporary > first);
  assert.ok(reserves.indexOf(4 * vertices, temporary + 1) > temporary);
  assert.ok(trial.usage().peak.live >= output + scratch);
  assert.equal(trial.usage().live, 0);
  assert.deepEqual(compiler.model.product(dressing, { type: "wearerSkin", deviation: 0 }), skin);
  assert.equal(calls.mock.calls.length, 1);
  assert.deepEqual(skin, ordinary.model.product(dressing, { type: "wearerSkin", deviation: 0 }));
  const reduced = 8 * (Math.ceil(carrier.value.positions.length / 3) + carrier.value.indices.length);
  assert.ok(reserves.includes(reduced), `missing wearer skin reserve ${reduced} in ${reserves.join(",")}`);
  assert.equal(trial.usage().live, 0);
});

test("provider work and reserveCopy refuse a bounded allocation before it happens", () => {
  const bytes = 1 << 20;
  const reserveOne = (context: IAutoMovieCompilerQueryContext, label: "work" | "copy"): true => {
    if (label === "work") {
      const work = context.work?.();
      if (!work) throw new Error("Expected a provider work observer.");
      const release = work.reserve(bytes);
      release();
    } else {
      const workspace = context as IWorkspaceContext;
      workspace[RESERVE_COPY]!(bytes)(undefined);
    }
    return true;
  };
  for (const [label, stage] of [["work", "a provider calculation"], ["copy", "reserving a copy"]] as const) {
    const bounded = createJobTrial({ live: bytes - 1 }, "bounded");
    const db = createDatabase({ trial: () => bounded });
    try {
      const reserve = query(db, "reserve-" + label, (context) => reserveOne(context, label));
      assert.throws(() => read(db, (context) => reserve(context, "")), (error: unknown) =>
        error instanceof TrialExhausted &&
        error.message === `The compiler trial stopped at live. Unresolved work includes ${stage}.`);
      assert.equal(bounded.usage().allocated, 0);
      assert.deepEqual([bounded.usage().live, bounded.usage().reserved], [0, 0]);
      assert.equal(bounded.usage().exceeded, "live");
    } finally {
      db.close();
    }
    const exact = createJobTrial({ live: bytes }, "bounded");
    const fitDb = createDatabase({ trial: () => exact });
    try {
      const reserve = query(fitDb, "reserve-exact-" + label, (context) => reserveOne(context, label));
      assert.equal(read(fitDb, (context) => reserve(context, "")), true);
      assert.equal(exact.usage().exceeded, null);
      assert.deepEqual([exact.usage().live, exact.usage().reserved], [0, 0]);
    } finally {
      fitDb.close();
    }
    const observed = createJobTrial({ live: bytes - 1 });
    const observeDb = createDatabase({ trial: () => observed });
    try {
      const reserve = query(observeDb, "reserve-observe-" + label, (context) => reserveOne(context, label));
      assert.equal(read(observeDb, (context) => reserve(context, "")), true);
      assert.equal(observed.usage().exceeded, "live");
      assert.equal(observed.usage().live, 0);
    } finally {
      observeDb.close();
    }
  }
});
