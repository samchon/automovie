import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePram } from "./AutoMovieArchetypePram";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Pram declares default swivel wheels, spoked rolling bands, sites and mass", () => {
  const product = read(AutoMovieArchetypePram.part());
  for (const id of ["grip", "bassinet", "axleStep"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const wheel of ["frontLeftSpin", "frontRightSpin", "backLeftSpin", "backRightSpin"]) {
    assert.ok(product.ports?.[`${wheel}Mark`], `${wheel}Mark`);
  }
  assert.ok(product.controls !== null && "frontLeftSwivel" in product.controls, "frontLeftSwivel");
  assert.ok(product.controls !== null && "frontRightSwivel" in product.controls, "frontRightSwivel");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Pram fixed front wheels omit swivel controls", () => {
  const product = read(AutoMovieArchetypePram.part({ frontWheels: "fixed" }));
  assert.equal(product.controls?.frontLeftSwivel, undefined);
  assert.equal(product.controls?.frontRightSwivel, undefined);
});

test("Pram supports folding hood and parking brake options", () => {
  const product = read(AutoMovieArchetypePram.part({
    hood: { radius: 0.45, cover: 120 },
    brake: { travel: 25, pedalLength: 0.12, pedalWidth: 0.08 },
    spokes: 6,
  }));
  assert.ok(product.ports?.hoodEdge, "hoodEdge");
  assert.ok(product.controls !== null && "hood" in product.controls, "hood control");
  assert.ok(product.controls !== null && "hoodFold" in product.controls, "hoodFold control");
  assert.ok(product.controls !== null && "brake" in product.controls, "brake control");
  assert.ok(product.sites?.some((site) => site.id === "brakePedal"), "brakePedal site");
});

test("Pram responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypePram.part());
  const numeric = read(AutoMovieArchetypePram.part({ length: 1.05 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypePram.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 1.05 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Pram forwards faulty depth and spoke count to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypePram.part({ depth: -1 })).errors.length > 0);
  assert.ok(readPartProducts(compiler, AutoMovieArchetypePram.part({ spokes: 2 })).errors.length > 0);
});
