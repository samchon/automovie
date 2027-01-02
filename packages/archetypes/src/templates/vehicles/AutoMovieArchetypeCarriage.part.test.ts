import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCarriage } from "./AutoMovieArchetypeCarriage";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Carriage declares cabin seat, driver box, doors, apertures, steering axle and four rolling wheels", () => {
  const product = read(AutoMovieArchetypeCarriage.part());
  for (const id of ["seat", "box", "coupling", "leftAperture", "rightAperture", "leftLineGrip", "rightLineGrip"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["leftDoor", "rightDoor", "frontAxle", "drawbarPitch", "frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Carriage supports catalog models", () => {
  for (const model of AutoMovieArchetypeCarriage.CHOICES.model) {
    const product = read(AutoMovieArchetypeCarriage.part({ model }));
    assert.ok(product.controls !== null && "leftDoor" in product.controls, `${model} leftDoor`);
  }
});

test("Carriage responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeCarriage.part());
  const numeric = read(AutoMovieArchetypeCarriage.part({ length: 2.5 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCarriage.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 2.5 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Carriage forwards faulty length and spoke count to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeCarriage.part({ length: -1 })).errors.length > 0);
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeCarriage.part({ spokes: 2 })).errors.length > 0);
});
