import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeFlower } from "./AutoMovieArchetypeFlower";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("flower stands on its stem with bloom port, site and bend controls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeFlower.part({ massKg: 0.02 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null);
  assertNear(product.weight.mass, 0.02, "mass");
  assertNear(product.bounds.size.y, 0.6096, "height");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["bloom"]);
  assert.ok(["stem", "stemBend", "stemBend2", "stemBend3"].every((name) => typeof product.controls![name] === "number"));
});

test("flower reports faulty dimensions and supports authored size", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeFlower.part({ height: 0.4, bloom: 0.05, massKg: 0.003 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null);
  assertNear(product.bounds.size.y, 0.4, "authored height");
  assertNear(product.weight.mass, 0.003, "authored mass");
  const faulty = readPartProducts(compiler, AutoMovieArchetypeFlower.part({ bloom: -0.03 }));
  assert.ok(faulty.errors.length > 0, "negative bloom reports a finding");
});

test("flower wires stem controls to hinge joints, adds leaves and separates disc from rays", () => {
  const asm = AutoMovieArchetypeFlower.part({ form: { leaves: 3 }, massKg: 0.01 });
  assert.ok(asm.controls && "joint" in asm.controls.stem! && "joint" in asm.controls.stemBend!);
  assert.ok(asm.controls && "joint" in asm.controls.stemBend2! && "joint" in asm.controls.stemBend3!);
  assert.equal(Object.keys(asm.uses).filter((name) => /^leaf\d+$/.test(name)).length, 3);
  assert.equal(asm.joins.disc?.from.use, "rays");
  assert.equal(asm.joins.disc?.from.name, "top");
});

test("flower constrains stem height above tilted bloom half-span", () => {
  const tall = AutoMovieArchetypeFlower.part({ height: 2, bloom: 0.3, form: { tilt: 60 }, massKg: 1.2 });
  assert.equal(tall.draw?.constraints?.[0]?.reason, "The stem rises from the ground to the bloom.");
  const tooWide = readPartProducts(compiler, AutoMovieArchetypeFlower.part({ height: 2, bloom: 5, form: { tilt: 60 }, massKg: 1.2 }));
  assert.ok(tooWide.errors.some((error) => error.reason.includes("The stem rises from the ground to the bloom.")));
});
