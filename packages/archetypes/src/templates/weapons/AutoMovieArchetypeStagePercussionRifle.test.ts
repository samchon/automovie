import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeStagePercussionRifle } from "./AutoMovieArchetypeStagePercussionRifle";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StagePercussionRifle part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStagePercussionRifle.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 3.6571) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["butt", "cock", "foreEnd", "grip", "hammer", "mouth", "nipple", "ramrod", "slingFront", "slingRear", "trigger", "triggerFace"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["cock", "ramrod", "trigger"]);
});

test("StagePercussionRifle applies lock color override to hammer, nipple and ramrod", () => {
  const rifle = AutoMovieArchetypeStagePercussionRifle.part({ colors: { lock: "#010203" } });
  for (const name of ["hammer", "nipple", "ramrod"] as const) {
    assert.equal((rifle.uses[name]!.part as { readonly element: { readonly color?: string } }).element.color, "#010203");
  }
});