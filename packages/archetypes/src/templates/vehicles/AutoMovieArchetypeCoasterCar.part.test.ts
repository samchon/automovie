import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCoasterCar } from "./AutoMovieArchetypeCoasterCar";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("CoasterCar declares four rolling wheels, boarding, seat and running sites", () => {
  const product = read(AutoMovieArchetypeCoasterCar.part());
  for (const id of ["running", "seat", "boarding"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["frontLeftSpin", "frontRightSpin", "rearLeftSpin", "rearRightSpin"]) {
    assert.ok(product.controls?.[id], `control ${id}`);
  }
  assert.ok(product.ports?.floorCenter, "floorCenter");
});

test("CoasterCar adds latched lap bar restraint when enabled", () => {
  const product = read(AutoMovieArchetypeCoasterCar.part({ restraint: true, mass: 195 }));
  assert.ok(product.controls?.restraint, "restraint control");
  assert.ok(product.controls?.restraintRelease, "restraintRelease channel");
  assert.ok(product.sites?.some((site) => site.id === "restraintBar"), "restraintBar site");
  assert.ok(Math.abs((product.weight?.mass ?? 0) - 195) < 1e-6);
});

test("CoasterCar responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeCoasterCar.part());
  const numeric = read(AutoMovieArchetypeCoasterCar.part({ length: 1.85 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCoasterCar.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.85 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("CoasterCar forwards faulty wheel clearance to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeCoasterCar.part({ wheelDiameter: 0.5, floorHeight: 0.3 })).errors.length > 0);
});
