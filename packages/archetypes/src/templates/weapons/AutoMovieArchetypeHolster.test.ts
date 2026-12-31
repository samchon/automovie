import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHolster } from "./AutoMovieArchetypeHolster";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("Holster part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeHolster.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 0.22) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["belt", "mount"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), []);
});

test("Holster applies ride offset, thickness, exposed height and lining color", () => {
  const holster = AutoMovieArchetypeHolster.part({
    kind: "holster",
    ride: 0.04,
    length: 0.2,
    thickness: 0.06,
    exposed: 0.05,
    colors: { lining: "#22110a" },
  });
  const lining = holster.uses.lining?.part;
  assert.ok(lining !== undefined && lining.type === "leaf" && lining.element.color === "#22110a");
  const base = readPartProducts(compiler, AutoMovieArchetypeHolster.part({ ride: 0 }));
  const raised = readPartProducts(compiler, holster);
  assert.deepEqual(base.errors, []);
  assert.deepEqual(raised.errors, []);
  assert.ok(raised.ports?.belt !== undefined && base.ports?.belt !== undefined);
  assert.ok(raised.ports.belt.xyz[1] > base.ports.belt.xyz[1]);
});
