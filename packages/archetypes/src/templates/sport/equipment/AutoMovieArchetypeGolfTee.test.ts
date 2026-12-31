import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeGolfTee } from "./AutoMovieArchetypeGolfTee";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("golf tee has a stem, lip and optional buried spike with seat and mount sites", () => {
  const plain = readPartProducts(compiler, AutoMovieArchetypeGolfTee.part());
  assert.deepEqual(plain.errors, []);
  assert.ok(plain.weight !== null && plain.weight.mass > 0);
  assert.deepEqual([...(plain.sites ?? []).map(({ id }) => id)].sort(), ["mount", "seat"]);
  const buried = readPartProducts(compiler, AutoMovieArchetypeGolfTee.part({ buried: 0.03 }));
  assert.deepEqual(buried.errors, []);
  assert.ok(buried.bounds !== null && buried.bounds.min.y < -0.029);
});
