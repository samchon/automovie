import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeKayakPaddle } from "./AutoMovieArchetypeKayakPaddle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("KayakPaddle declares ferrule, feather hinge, both blades, restPairs and mass", () => {
  const part = AutoMovieArchetypeKayakPaddle.part();
  const product = read(part);
  for (const id of ["leftShaftGrip", "rightShaftGrip", "leftGrip", "rightGrip", "leftTip", "rightTip"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `published site: ${id}`);
  }
  assert.ok(product.controls !== null && "feather" in product.controls, "feather control");
  assert.equal(part.type === "assembly" ? part.rig?.restPairs?.length : 0, 3, "3 restPairs");
  assert.ok(Math.abs((product.weight?.mass ?? 0) - 1.042) < 1e-6, "Werner Skagit mass");
});

test("KayakPaddle responds to length and binds symbolic length from its enclosing draw", () => {
  const base = read(AutoMovieArchetypeKayakPaddle.part());
  const numeric = read(AutoMovieArchetypeKayakPaddle.part({ length: 2.55 }));
  assert.ok(Math.abs(numeric.bounds!.size.x - base.bounds!.size.x) > 1e-6, "length changes bounds");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeKayakPaddle.part({ length: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 2.55 } },
    }),
  );
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("KayakPaddle forwards faulty bladeWidth to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeKayakPaddle.part({ bladeWidth: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
