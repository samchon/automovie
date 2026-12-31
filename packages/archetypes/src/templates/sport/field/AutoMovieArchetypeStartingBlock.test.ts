import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStartingBlock } from "./AutoMovieArchetypeStartingBlock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StartingBlock declares spikes group, sliding tilted clamps, sites and controls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStartingBlock.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 7.7) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["front", "rear"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["frontSlide", "rearSlide"]);
});

test("StartingBlock applies PBS15-02-W defaults, left frontFoot, angles and zero spikes", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStartingBlock.part({
    model: "PBS15-02-W",
    frontFoot: "left",
    angle: 45,
    rearAngle: 60,
    spikes: 0,
  }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 5.4) < 1e-6);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["frontSlide", "rearSlide"]);

  const faulty = readPartProducts(compiler, AutoMovieArchetypeStartingBlock.part({ spikes: -1 }));
  assert.ok(faulty.errors.length > 0);
});
