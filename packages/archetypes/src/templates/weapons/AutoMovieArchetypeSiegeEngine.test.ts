import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeSiegeEngine } from "./AutoMovieArchetypeSiegeEngine";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("SiegeEngine part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeSiegeEngine.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 6000) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["frame", "pin", "pouch", "winch"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["arm", "pin", "sling", "winch"]);
});

test("SiegeEngine wires counterweight mass, crew pull variant and sling line length", () => {
  const weighted = AutoMovieArchetypeSiegeEngine.part({
    counterweight: 1800,
    sling: "folded",
    slingLength: 3.1,
  });
  const cw = weighted.uses.counterweight?.part;
  assert.ok(cw !== undefined && cw.type === "leaf" && cw.element.weight.type === "measured");
  assert.equal(cw.element.weight.kg, 1800);
  assert.ok(weighted.lines?.sling !== undefined);
  assert.equal((weighted.lines.sling as { readonly length?: number }).length, 3.1);

  const crew = AutoMovieArchetypeSiegeEngine.part({ pull: "crew" });
  assert.equal(crew.uses.counterweight, undefined);
  assert.ok(crew.uses.pullRopes !== undefined);
});
