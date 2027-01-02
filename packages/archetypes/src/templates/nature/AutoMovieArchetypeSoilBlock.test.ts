import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSoilBlock } from "./AutoMovieArchetypeSoilBlock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("soil block declares its measured mass and loose joint", () => {
  const part = AutoMovieArchetypeSoilBlock.part({ width: 0.4, height: 0.2, depth: 0.3, kg: 24 });
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, 24, "mass");
  assert.deepEqual(product.bounds.size, { x: 0.4, y: 0.2, z: 0.3 });
  assert.deepEqual(part.rig?.loose, [{ type: "joints", id: "looseSoil", joints: ["soil"] }]);
});

test("soil block weighs an unstated block by bulk density and reports faults", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSoilBlock.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  assertNear(product.weight.mass, 0.5 * 0.25 * 0.5 * 1400, "bulk mass");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeSoilBlock.part({ width: -0.5 }));
  assert.ok(faulty.errors.length > 0, "negative width reports a finding");
});
