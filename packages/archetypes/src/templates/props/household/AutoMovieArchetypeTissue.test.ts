import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTissue } from "./AutoMovieArchetypeTissue";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("tissue lies flat at its size and mass with grip and face", () => {
  const ref = AutoMovieArchetypeTissue.REFERENCE;
  const product = readPartProducts(compiler, AutoMovieArchetypeTissue.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null && product.weight !== null);
  assertNear(product.bounds.size.x, ref.width, "width");
  assertNear(product.bounds.size.y, ref.thickness, "thickness");
  assertNear(product.bounds.size.z, ref.length, "length");
  assertNear(product.weight.mass, 0.037 * ref.width * ref.length, "mass");
  assert.deepEqual([...(product.sites ?? [])].map(({ id }) => id).sort(), ["face", "grip"]);
  const grip = product.sites!.find(({ id }) => id === "grip")!.frame.translation;
  const face = product.sites!.find(({ id }) => id === "face")!.frame.translation;
  assertTriple([grip.x, grip.y, grip.z], [0, 0.5 * ref.thickness, 0], "grip");
  assertTriple([face.x, face.y, face.z], [0, ref.thickness, 0], "face");
});

test("tissue binds symbolic sizes and carries measured sheet yield", () => {
  const fabric = { bending: 0.00003, shear: 36 };
  const product = readPartProducts(compiler, AutoMovieArchetypeTissue.part({
    kg: 0.002,
    sheet: { fabric, source: "sheet test" },
  }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null);
  assertNear(product.weight.mass, 0.002, "measured mass");
  assert.ok(product.yields !== null && Object.keys(product.yields).length === 1);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTissue.part({ thickness: -0.001 }));
  assert.ok(faulty.errors.length > 0, "negative thickness reports a finding");
});
