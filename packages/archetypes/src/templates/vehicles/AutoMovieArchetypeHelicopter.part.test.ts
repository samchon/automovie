import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHelicopter } from "./AutoMovieArchetypeHelicopter";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Helicopter declares cabin doors, flight controls, rotors and mass", () => {
  const product = read(AutoMovieArchetypeHelicopter.part());
  for (const id of ["mainRotor", "tailRotor", "cyclicPitch", "cyclicRoll", "leftCollective", "rightCollective", "leftPedal", "rightPedal", "leftFrontDoor", "rightRearDoor"]) {
    assert.ok(product.controls?.[id], `control ${id}`);
  }
  for (const id of ["cabin", "leftFrontSeat", "rightRearSeat", "leftCyclicGrip", "rightCollectiveGrip", "leftSkid", "rightSkid", "tail"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Helicopter responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeHelicopter.part());
  const numeric = read(AutoMovieArchetypeHelicopter.part({ length: 12.5 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeHelicopter.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 12.5 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Helicopter forwards faulty width to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeHelicopter.part({ width: -1 })).errors.length > 0);
});
