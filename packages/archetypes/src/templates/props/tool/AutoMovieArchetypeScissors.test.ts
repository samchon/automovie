import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeScissors } from "./AutoMovieArchetypeScissors";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("scissors declare pivot, both rings, cut edge and tip", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeScissors.part({ kg: 0.05 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.controls !== null);
  assert.ok(Math.abs(product.weight.mass - 0.05) <= 1e-12, `mass ${product.weight.mass}`);
  assert.ok(typeof product.controls.pivot === "number");
  assert.ok(["fingerRing", "thumbRing", "cutEdge", "tip"].every((id) => (product.sites ?? []).some((site) => site.id === id)));
});

test("scissors open on their pivot and report faulty sizes", () => {
  const part = AutoMovieArchetypeScissors.part({ opening: 30 });
  const opened = readPartProducts(compiler, part, { pivot: 30 });
  assert.deepEqual(opened.errors, []);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeScissors.part({ blade: -0.07 }));
  assert.ok(faulty.errors.length > 0, "negative blade reports a finding");
});
