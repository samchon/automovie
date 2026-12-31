import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHurdle } from "./AutoMovieArchetypeHurdle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Hurdle declares chamfered top bar, cross rail, finishes, sliding counterweights and mirror symmetry", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHurdle.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.bounds.max.z <= 0.02);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 10) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["bar", "top"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["leftWeight", "rightWeight"]);
  assert.equal(product.symmetries?.length, 1);
  assert.deepEqual(product.symmetries?.[0]?.values ?? [], []);
  assert.ok(Object.keys(product.solids ?? {}).some((name) => name.includes("crossRail")));
});

test("Hurdle honors race kind heights, custom barEdge and reports negative height", () => {
  const women = readPartProducts(compiler, AutoMovieArchetypeHurdle.part({ kind: "women100", barEdge: 0.004 }));
  assert.deepEqual(women.errors, []);
  assert.ok(women.bounds !== null && Math.abs(women.bounds.max.y - 0.838) < 1e-6);

  const showcase = readPartProducts(compiler, AutoMovieArchetypeHurdle.part({
    height: 0.2,
    width: 1.15,
    railHeight: 0.06,
    barHeight: 0.04,
    barKg: 0.3,
    massKg: 10,
    footLength: 0.6,
    postThickness: 0.03,
    barDepth: 0.02,
  }));
  assert.deepEqual(showcase.errors, []);
  assert.ok(showcase.bounds !== null);
  assert.ok(Math.abs(showcase.bounds.min.y) < 1e-6);
  assert.ok(Math.abs(showcase.bounds.max.y - 0.2) < 1e-6);
  assert.ok(Math.abs(showcase.bounds.max.x - showcase.bounds.min.x - 1.15) < 1e-6);

  const faulty = readPartProducts(compiler, AutoMovieArchetypeHurdle.part({ height: -0.5 }));
  assert.ok(faulty.errors.length > 0);
});
