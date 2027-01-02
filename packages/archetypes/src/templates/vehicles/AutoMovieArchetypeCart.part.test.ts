import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeCart } from "./AutoMovieArchetypeCart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Cart defaults to horse cart with bench, shafts, traces and rolling wheels", () => {
  const product = read(AutoMovieArchetypeCart.part());
  for (const id of ["seat", "footboard", "coupling", "leftTrace", "rightTrace", "leftLineGrip", "rightLineGrip"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  for (const id of ["leftSpin", "rightSpin"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Cart routes trolley and wheelbarrow kinds", () => {
  const trolley = read(AutoMovieArchetypeCart.part({ kind: "trolley" }));
  assert.ok(trolley.sites?.some((site) => site.id === "grip"), "trolley grip");
  assert.ok(trolley.sites?.some((site) => site.id === "load"), "trolley load");

  const barrow = read(AutoMovieArchetypeCart.part({ kind: "wheelbarrow" }));
  assert.ok(barrow.sites?.some((site) => site.id === "leftGrip"), "wheelbarrow leftGrip");
  assert.ok(barrow.sites?.some((site) => site.id === "rightGrip"), "wheelbarrow rightGrip");
  assert.ok(barrow.sites?.some((site) => site.id === "load"), "wheelbarrow load");
  assert.ok(barrow.controls !== null && "wheelSpin" in barrow.controls, "wheelbarrow wheelSpin");
});

test("Cart carries the stated mass and hand positions through both hand cart routes", () => {
  const trolley = read(AutoMovieArchetypeCart.part({
    kind: "trolley", handleHeight: 1.04, mass: 24, rearCastors: "fixed",
  }));
  const barrow = read(AutoMovieArchetypeCart.part({
    kind: "wheelbarrow", handleHeight: 0.68, handleSpacing: 0.64, mass: 16,
  }));
  assert.ok(trolley.weight && barrow.weight);
  assertNear(trolley.weight.mass, 24, "trolley mass");
  assertNear(barrow.weight.mass, 16, "wheelbarrow mass");
  const grip = trolley.sites?.find(({ id }) => id === "grip");
  assert.ok(grip);
  assertNear(grip.frame.translation.y, 1.04, "push bar height");
  for (const [name, x] of [["leftGrip", 0.32], ["rightGrip", -0.32]] as const) {
    const handle = barrow.sites?.find(({ id }) => id === name);
    assert.ok(handle);
    assertNear(handle.frame.translation.x, x, name);
    assertNear(handle.frame.translation.y, 0.68, name);
  }
});

test("Cart routes wagon, carriage, chariot, limber and rickshaw kinds", () => {
  const wagon = read(AutoMovieArchetypeCart.part({ kind: "wagon" }));
  assert.ok(wagon.sites?.some((site) => site.id === "inside"));
  assert.ok(wagon.controls !== null && "frontAxle" in wagon.controls);
  assert.ok(wagon.controls !== null && "drawbarPitch" in wagon.controls);

  const carriage = read(AutoMovieArchetypeCart.part({ kind: "carriage" }));
  assert.ok(carriage.controls !== null && "leftDoor" in carriage.controls);
  assert.ok(carriage.controls !== null && "rightDoor" in carriage.controls);

  const chariot = read(AutoMovieArchetypeCart.part({ kind: "chariot" }));
  assert.ok(chariot.sites?.some((site) => site.id === "inside"));
  assert.ok(chariot.sites?.some((site) => site.id === "edge"));

  const limber = read(AutoMovieArchetypeCart.part({ kind: "limber" }));
  assert.ok(limber.sites?.some((site) => site.id === "load"));
  assert.ok(limber.controls !== null && "chest" in limber.controls);

  const rickshaw = read(AutoMovieArchetypeCart.part({ kind: "rickshaw" }));
  assert.ok(rickshaw.sites?.some((site) => site.id === "leftGrip"));
  assert.ok(rickshaw.sites?.some((site) => site.id === "seat"));
});

test("Cart responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeCart.part({ kind: "cart" }));
  const numeric = read(AutoMovieArchetypeCart.part({ kind: "cart", length: 2.5 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeCart.part({ kind: "cart", length: { dimension: "outer" } }),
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

test("Cart forwards faulty length to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeCart.part({ kind: "cart", length: -1 })).errors.length > 0);
});
