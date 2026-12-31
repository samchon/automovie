import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeShrub } from "./AutoMovieArchetypeShrub";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("shrub declares crown, stems spaced in degrees, heart ports and wind controls", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeShrub.part({ height: 1.5, width: 1.2, form: { stems: 4 }, massKg: 2 }));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null && product.controls !== null && product.ports !== null);
  assertNear(product.weight.mass, 2, "mass");
  assertNear(product.bounds.size.y, 1.5, "height");
  assert.ok(["stem0Heart", "stem1Heart", "stem2Heart", "stem3Heart"].every((name) => name in product.ports!));
  assertNear(product.ports.stem0Heart.xyz[0], 0.6, "stem0 +X");
  assertNear(product.ports.stem1Heart.xyz[2], 0.6, "stem1 +Z");
  assertNear(product.ports.stem2Heart.xyz[0], -0.6, "stem2 -X");
  assert.ok(typeof product.controls.stem0 === "number");
});

test("shrub reports faulty dimensions", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeShrub.part({ height: -1 }));
  assert.ok(faulty.errors.length > 0, "negative height reports a finding");
});

test("shrub wires stems to hinges over an ellipsoidal crown and enforces stem count limit", () => {
  const asm = AutoMovieArchetypeShrub.part({ form: { stems: 3 }, massKg: 1.5 });
  assert.ok(asm.controls && "joint" in asm.controls.stem0!);
  const crown = asm.uses.crown?.part;
  assert.ok(crown?.type === "leaf" && crown.element.shape.type === "ellipsoid");
  const invalid = AutoMovieArchetypeShrub.part({ form: { stems: 0 } });
  assert.equal(Object.keys(invalid.uses).filter((name) => /^stem\d+$/.test(name)).length, 0);
});

test("shrub bounds crownBase and stemHeart inside (0, 1)", () => {
  const shrub = AutoMovieArchetypeShrub.part({ height: 1, width: 1.2, form: { crownBase: 0.3, stemHeart: 0.4 }, massKg: 3 });
  assert.equal(shrub.draw?.limits?.crownBase?.source, "The crown begins above the ground.");
  assert.equal(shrub.draw?.limits?.stemHeart?.source, "The stems end inside the crown.");
  assert.equal(shrub.draw?.fixed?.crownBase, 0.3);
  assert.equal(shrub.draw?.fixed?.stemHeart, 0.4);
});
