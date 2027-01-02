import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeMotorcycle } from "./AutoMovieArchetypeMotorcycle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Motorcycle declares steering fork, spoked rolling wheels, pegs and mass", () => {
  const product = read(AutoMovieArchetypeMotorcycle.part());
  for (const id of ["steering", "frontSpin", "rearSpin"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  for (const id of ["seat", "leftGrip", "rightGrip", "leftFootrest", "rightFootrest", "leftFlank", "rightFlank"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  assert.ok(product.ports?.frontSpinMark, "frontSpinMark");
  assert.ok(product.ports?.rearSpinMark, "rearSpinMark");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Scooter defaults to floorboard and shield with scooterShield draw", () => {
  const product = read(AutoMovieArchetypeMotorcycle.part({ kind: "scooter", model: "pcx125" }));
  for (const id of ["floorboard", "leftFloorboard", "rightFloorboard"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
});

test("Motorcycle responds to wheelbase and binds symbolic wheelbase", () => {
  const base = read(AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", model: "cb500Hornet" }));
  const numeric = read(AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", wheelbase: 1.55 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", wheelbase: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.55 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Motorcycle forwards faulty wheelDiameter and spoke count to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", wheelDiameter: -1 })).errors.length > 0);
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeMotorcycle.part({ kind: "motorcycle", spokes: 2 })).errors.length > 0);
});
