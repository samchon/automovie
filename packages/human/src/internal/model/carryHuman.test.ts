import type { IAutoMovieCompilerModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carryHuman } from "./carryHuman";
import { humanFinding } from "./humanFinding";

test("a carrier keeps shared notices once in product order on success, failure and recovery", () => {
  const carrier = { target: "human", id: "walker" } as const;
  const mass = { ...humanFinding("human.mass", "range", ["massKg"], "one mass", "prior"), severity: "warning" as const };
  const site = { ...humanFinding("human.site", "range", ["head"], "one head", "site"), severity: "warning" as const };
  const error = humanFinding("human.site", "reference", ["head"], "a head", "missing");
  for (const fail of [false, true, false]) {
    const reads: string[] = [];
    const product = ((...[, query]: IAutoMovieCompilerModel.IProduct) => {
      reads.push(query.type);
      if (query.type === "bodyMeasure") return { success: true, value: 64, warnings: [mass] };
      if (query.type === "humanoid") return { success: true, value: { bones: [] }, warnings: [site] };
      if (query.type !== "site") throw new Error(query.type);
      const warnings = [mass, site];
      return fail ? { success: false, value: null, errors: [error], warnings }
        : { success: true, value: {
          bone: "head", point: { x: 0, y: 0, z: 0.09 },
          normal: { x: 0, y: 0, z: 1 }, forward: { x: 0, y: 1, z: 0 },
        }, warnings };
    }) as IAutoMovieCompilerModel["product"];
    const result = carryHuman({ run: () => assert.fail("A direct carrier has no skin lookup") },
      product, carrier, { names: ["mass"], site: "forehead", solids: false });
    assert.deepEqual(reads, fail ? ["bodyMeasure", "site"] : ["bodyMeasure", "site", "humanoid"]);
    assert.deepEqual(result.value.measured.mass, { value: 64, unit: "kg" });
    assert.deepEqual(result.warnings, [mass, site]);
    assert.equal(result.success, !fail);
    if (!result.success) assert.deepEqual(result.errors, [error]);
  }
});
