import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTissueBox } from "./AutoMovieArchetypeTissueBox";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test.each([
  [{}, 0.16258, [0.225, 0.092, 0.115]],
  [{ kind: "cube" }, 0.16158, [0.111, 0.164, 0.111]],
] as const)("stands a tissue box of %j with a tissue in its slot", (params, kg, size) => {
  const product = readPartProducts(compiler, AutoMovieArchetypeTissueBox.part(params));
  assert.deepEqual(product.errors, []);
  assert.ok(product.weight !== null && product.bounds !== null);
  assertNear(product.weight.mass, kg, "mass");
  assertNear(product.bounds.size.x, size[0], "length");
  assertNear(product.bounds.size.y, size[1], "height");
  assertNear(product.bounds.size.z, size[2], "width");
});

test("tissue box draws its tissue out of the slot up to the stack", () => {
  const box = AutoMovieArchetypeTissueBox.part();
  const rest = readPartProducts(compiler, box);
  const pull = 0.052 - (0.002 + 0.7 * 0.048);
  const moved = readPartProducts(compiler, box, { tissuePull: pull - 1e-9 });
  assert.deepEqual(rest.errors, []);
  assert.ok(rest.controls !== null && moved.controls !== null);
  const restSite = rest.sites!.find(({ id }) => id === "pullTip")!;
  const movedSite = moved.sites!.find(({ id }) => id === "pullTip")!;
  const restAt = restSite.frame.translation;
  const movedAt = movedSite.frame.translation;
  assertTriple([restAt.x, restAt.y, restAt.z], [0, 0.092, 0.0025], "tip in the slot");
  assertTriple([movedAt.x, movedAt.y, movedAt.z], [0, 0.092 + pull - 1e-9, 0.0025], "tip drawn out");
  assert.ok(restAt !== movedAt);
});

test("tissue box binds measured sheet and reports faulty dimensions", () => {
  const fabric = { bending: 0.00003, shear: 36 };
  const sheet = AutoMovieArchetypeTissueBox.part({ sheet: { fabric, source: "sheet test" } });
  const product = readPartProducts(compiler, sheet);
  assert.deepEqual(product.errors, []);
  assert.ok(product.yields !== null);
  const names = Object.keys(product.yields);
  assert.equal(names.length, 1);
  assert.match(names[0]!, /tissueTip/);
  expectYield(product.yields[names[0]!], fabric);
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTissueBox.part({ height: -0.05 }));
  assert.ok(faulty.errors.length > 0, "negative height reports a finding");
});

function expectYield(value: unknown, fabric: unknown): void {
  assert.ok(value !== null && typeof value === "object");
  assert.equal((value as { type?: unknown }).type, "sheet");
  assert.deepEqual((value as { fabric?: unknown }).fabric, fabric);
}
