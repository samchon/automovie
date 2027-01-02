import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeDinghy } from "./AutoMovieArchetypeDinghy";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Dinghy declares full sailing rig, controls, sites and ports", () => {
  const product = read(AutoMovieArchetypeDinghy.part());
  for (const id of ["boom", "jib", "daggerboard", "rudder", "extensionSwing", "extensionLift", "sheetSwing", "sheetLift"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  for (const id of ["helmTop", "crewTop", "sheetBlock", "clew", "tillerEnd", "tiller", "mainSheet"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  assert.ok(product.ports?.boardHead, "boardHead");
  assert.ok(product.ports?.jibClew, "jibClew");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Dinghy omits jib when jib is none", () => {
  const product = read(AutoMovieArchetypeDinghy.part({ jib: "none" }));
  assert.equal(product.controls?.jib, undefined);
  assert.equal(product.ports?.jibClew, undefined);
});

test("Dinghy responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeDinghy.part());
  const numeric = read(AutoMovieArchetypeDinghy.part({ length: 4.1 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeDinghy.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 4.1 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Dinghy forwards faulty length to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeDinghy.part({ length: -1 })).errors.length > 0);
});
