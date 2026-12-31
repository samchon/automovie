import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypeShot } from "./AutoMovieArchetypeShot";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("shot rests on the floor with category diameter and mass", () => {
  const men = readPartProducts(compiler, AutoMovieArchetypeShot.part());
  assert.deepEqual(men.errors, []);
  assert.ok(men.bounds !== null && Math.abs(men.bounds.min.y) < 1e-9 && Math.abs(men.bounds.max.y - 0.12) < 1e-9);
  assert.ok(men.weight !== null && Math.abs(men.weight.mass - 7.26) < 1e-9);
  const women = readPartProducts(compiler, AutoMovieArchetypeShot.part({ kind: "women" }));
  assert.ok(women.weight !== null && Math.abs(women.weight.mass - 4) < 1e-9);
  assert.deepEqual([...(women.sites ?? []).map(({ id }) => id)].sort(), ["grip", "top"]);
});
