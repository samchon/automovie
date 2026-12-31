import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCableCar } from "./AutoMovieArchetypeCableCar";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("CableCar declares hanger swing, coupled sliding doors, benches and mass", () => {
  const product = read(AutoMovieArchetypeCableCar.part());
  for (const id of ["inside", "frontSeat", "rearSeat"]) {
    assert.ok(product.sites?.some((s) => s.id === id), `site: ${id}`);
  }
  for (const c of ["hanger", "frontDoor", "rearDoor"]) {
    assert.ok(product.controls !== null && c in product.controls, `control: ${c}`);
  }
  assert.ok(product.couplings?.some((c) =>
    c.type === "sum" &&
    c.terms.some(({ coordinate, factor }) => coordinate.of === "rearDoor" && factor === 1) &&
    c.terms.some(({ coordinate, factor }) => coordinate.of === "frontDoor" && factor === -1),
  ), "rearDoor follows frontDoor");
  assert.ok(Math.abs((product.weight?.mass ?? 0) - 650) < 1e-6, "reference mass");
});

test("CableCar responds to cabinLength and binds symbolic cabinWidth", () => {
  const base = read(AutoMovieArchetypeCableCar.part());
  const numeric = read(AutoMovieArchetypeCableCar.part({ cabinLength: 3 }));
  assert.ok(Math.abs(numeric.bounds!.size.z - base.bounds!.size.z) > 1e-6, "cabinLength changes length");
  const symbolic = read(
    AutoMovieArchetypePart.use(AutoMovieArchetypeCableCar.part({ cabinWidth: { dimension: "outer" } }), {
      draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 2.2 } },
    }),
  );
  assert.ok((symbolic.weight?.mass ?? 0) > 0, "symbolic cabinWidth compiles");
});

test("CableCar forwards faulty cabinWidth to the compiler", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeCableCar.part({ cabinWidth: -1 }));
  assert.ok(product.errors.length > 0, "compiler finding");
});
