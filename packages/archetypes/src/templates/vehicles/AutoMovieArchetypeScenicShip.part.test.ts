import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeScenicShip } from "./AutoMovieArchetypeScenicShip";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("ScenicShip squareSail declares deck sites, helmWheel, rudder and sails", () => {
  const product = read(AutoMovieArchetypeScenicShip.part({ kind: "squareSail" }));
  for (const id of ["top", "boarding", "aftTop", "helm", "helmRim", "head-0-0", "clewPort-0-0", "clewStarboard-0-0"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  assert.ok(product.controls?.helmWheel, "helmWheel");
  assert.ok(product.controls?.rudder, "rudder");
  assert.ok(product.ports?.rudderEdge, "rudderEdge");
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("ScenicShip oared declares benches, oars and steering oar tiller", () => {
  const product = read(AutoMovieArchetypeScenicShip.part({ kind: "oared", benches: 2 }));
  assert.ok(product.controls?.rudder, "rudder");
  assert.equal(product.controls?.helmWheel, undefined);
  assert.ok(product.sites?.some((site) => site.id === "tiller"), "tiller");
  assert.ok(product.sites?.some((site) => site.id === "rower-port-0"), "rower-port-0");
  assert.ok(product.controls?.["oarSweep-starboard-1"], "oarSweep-starboard-1");
});

test("ScenicShip wheelhouse declares helmWheel and rudder", () => {
  const product = read(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse" }));
  assert.ok(product.controls?.helmWheel, "helmWheel");
  assert.ok(product.controls?.rudder, "rudder");
});

test("ScenicShip responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse" }));
  const numeric = read(AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse", length: 24 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeScenicShip.part({ kind: "wheelhouse", length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 24 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});
