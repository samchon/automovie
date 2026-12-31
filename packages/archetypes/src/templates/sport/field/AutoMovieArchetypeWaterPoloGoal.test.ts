import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeWaterPoloGoal } from "./AutoMovieArchetypeWaterPoloGoal";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("WaterPoloGoal declares stays, floats, netting, BANDS and mass", () => {
  assert.ok(AutoMovieArchetypeWaterPoloGoal.BANDS.width !== undefined);
  assert.ok(AutoMovieArchetypeWaterPoloGoal.BANDS.height !== undefined);
  assert.ok(AutoMovieArchetypeWaterPoloGoal.BANDS.bar !== undefined);
  const product = readPartProducts(compiler, AutoMovieArchetypeWaterPoloGoal.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 35) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["mouth"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("WaterPoloGoal supports hemEdges, custom build stays and cords", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeWaterPoloGoal.part({
    hemEdges: true,
    build: {
      rear: 0.62,
      stay: { radius: 0.02, foot: 0.04 },
      cord: 0.004,
      rows: 6,
      columns: 18,
    },
  }));
  assert.deepEqual(product.errors, []);
  const ids = (product.sites ?? []).map(({ id }) => id);
  for (const id of ["mouth", "hemCrossbar", "hemRail", "hemPostLeft", "hemPostRight", "hemTopLeft", "hemTopRight", "hemRearLeft", "hemRearRight"]) {
    assert.ok(ids.includes(id), `expected site ${id}`);
  }
});
