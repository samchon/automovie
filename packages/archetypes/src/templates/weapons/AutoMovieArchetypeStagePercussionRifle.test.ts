import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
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
test("StagePercussionRifle applies butt, comb, bore and cock overrides through staged poses", () => {
  const part = AutoMovieArchetypeStagePercussionRifle.part({
    length: 1.102, barrel: 0.702,
    build: { butt: 0.1, comb: 0.024, bore: 0.014, trigger: { depth: 0.008 }, triggerTravel: 0.009 },
    lock: { cock: 45 },
  });
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  const cock = product.joints?.find(({ id }) => id === "hammer");
  assert.ok(cock !== undefined && Math.abs(cock.axes[0]!.range![1]! - 45) <= 1e-9, "authored cock range");
  readObjects({ gun: part }, ({ site }) => {
    assertTriple(site("gun", "butt").at, [0, 0.024 - 0.06, 0], "butt site", 1e-9);
    assertTriple(site("gun", "slingRear").at, [0, 0.024 - 0.12, 0.05], "rear swivel follows butt and comb", 1e-9);
    const nipple = site("gun", "nipple").at;
    assertTriple(nipple, [-0.012, 0.016, 0.4 + 0.01], "nipple fixed", 1e-9);
    assertTriple(site("gun", "nipple", { cock: 45 }).at, nipple, "nipple stays under cocked hammer", 1e-9);
    const angle = (45 * Math.PI) / 180;
    assertTriple(
      site("gun", "hammer", { cock: 45 }).at,
      [-0.014, 0.056 * Math.cos(angle) - 0.012, 0.4 - 0.03 - 0.056 * Math.sin(angle)],
      "drawn spur at authored cock range", 1e-9,
    );
    assertTriple(site("gun", "trigger").at, [0, -0.038, 0.34], "trigger rest", 1e-9);
    assertTriple(site("gun", "trigger", { trigger: 0.009 }).at, [0, -0.038, 0.331], "trigger travel", 1e-9);
  });
});

test("StagePercussionRifle weighs a changed gun by its matter and a stated one as stated", () => {
  const stated = readPartProducts(compiler, AutoMovieArchetypeStagePercussionRifle.part({ barrel: 0.8, kg: 4 }));
  assert.ok(Math.abs(stated.weight!.mass - 4) <= 1e-9, "stated mass");
  const trigger = (depth: number) => AutoMovieArchetypeStagePercussionRifle.part({
    build: { trigger: { width: 0.008, height: 0.02, depth } },
  });
  const own = readPartProducts(compiler, trigger(0.006));
  const deeper = readPartProducts(compiler, trigger(0.008));
  const more = 7850 * 0.008 * 0.02 * 0.002;
  assert.ok(Math.abs((deeper.weight!.mass - own.weight!.mass) - more) <= 1e-9, "trigger mass delta");
  const bore = (bore: number) => readPartProducts(compiler, AutoMovieArchetypeStagePercussionRifle.part({ build: { bore } }));
  const narrow = bore(0.0114);
  const wide = bore(0.014);
  const boreMore = 7850 * Math.PI * (0.007 ** 2 - 0.0057 ** 2) * 0.702;
  assert.ok(Math.abs((narrow.weight!.mass - wide.weight!.mass) - boreMore) <= 1e-6 * boreMore, "bore mass delta");
});
