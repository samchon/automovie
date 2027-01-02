import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("StageMatchlock part declares its public places, controls and mass", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStageMatchlock.part());
  assert.deepEqual(product.errors, []);
  assert.ok(product.bounds !== null);
  assert.ok(product.weight !== null && Math.abs(product.weight.mass - 4.5) < 1e-6);
  assert.deepEqual([...(product.sites ?? []).map(({ id }) => id)].sort(), ["butt", "cock", "foreEnd", "grip", "match", "mouth", "pan", "serpentine", "slingFront", "slingRear", "trigger", "triggerFace"]);
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["cock", "trigger"]);
});

test("StageMatchlock adds match and jaw when lock options are provided", () => {
  const product = readPartProducts(compiler, AutoMovieArchetypeStageMatchlock.part({
    lock: { pan: { width: 0.02 } },
  }));
  assert.deepEqual(product.errors, []);
  assert.ok((product.sites ?? []).some(({ id }) => id === "jaw"));
  assert.deepEqual(Object.keys(product.controls ?? {}).sort(), ["cock", "trigger"]);
});

test("StageMatchlock forwards build and lock dimension overrides into barrel, pan, serpentine and match", () => {
  const gun = AutoMovieArchetypeStageMatchlock.part({
    build: { radius: 0.016, bore: 0.014, triggerTravel: 0.009 },
    lock: { serpentine: 0.09, pan: { width: 0.03, height: 0.01, depth: 0.04 }, cord: 0.005, tail: 0.07, cock: 55 },
  });
  const barrel = gun.uses.barrel?.part;
  assert.ok(barrel !== undefined && barrel.type === "leaf" && barrel.element.shape.type === "tube");
  assert.equal(barrel.element.shape.stations[0]?.outer, 0.016);
  assert.deepEqual(barrel.element.shape.stations[1]?.outer, 0.016);
  assert.deepEqual(barrel.element.shape.stations[0]?.inner, { operator: "*", left: 0.5, right: 0.014 });
  assert.deepEqual(barrel.element.shape.stations[1]?.inner, { operator: "*", left: 0.5, right: 0.014 });
  const pan = gun.uses.pan?.part;
  assert.ok(pan !== undefined && pan.type === "leaf" && pan.element.shape.type === "box");
  assert.equal(pan.element.shape.width, 0.03);
  assert.ok(gun.uses.match !== undefined);
});

test("StageMatchlock poses its match, fixed pan and sliding trigger through staged values", () => {
  const breech = 1.14 - 0.811;
  readObjects({ gun: AutoMovieArchetypeStageMatchlock.part() }, ({ site }) => {
    assertTriple(site("gun", "pan").at, [-0.02, 0.009, breech + 0.02], "pan", 1e-9);
    assertTriple(site("gun", "match").at, [-0.022, 0.012, breech + 0.02], "lowered match", 1e-9);
    const [sine, cosine] = [Math.sin((40 * Math.PI) / 180), Math.cos((40 * Math.PI) / 180)];
    assertTriple(
      site("gun", "match", { cock: 40 }).at,
      [-0.022, 0.012 * cosine + 0.06 * sine, breech - 0.04 + 0.06 * cosine - 0.012 * sine],
      "raised match", 1e-9,
    );
    assertTriple(site("gun", "pan", { cock: 40 }).at, [-0.02, 0.009, breech + 0.02], "fixed pan", 1e-9);
    assertTriple(site("gun", "trigger").at, [0, -0.045, 0.34], "trigger rest", 1e-9);
    for (const trigger of [0.003, 0.006]) {
      assertTriple(site("gun", "trigger", { trigger }).at, [0, -0.045, 0.34 - trigger], "trigger travel", 1e-9);
    }
  });
});

test("StageMatchlock applies butt, comb, bore and cock overrides", () => {
  const part = AutoMovieArchetypeStageMatchlock.part({
    build: { butt: 0.1, comb: 0.024, bore: 0.014, triggerTravel: 0.009 },
    lock: { cock: 55 },
  });
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  const cock = product.joints?.find(({ id }) => id === "serpentine");
  assert.ok(cock !== undefined && Math.abs(cock.axes[0]!.range![1]! - 55) <= 1e-9, "authored cock range");
  readObjects({ gun: part }, ({ site }) => {
    assertTriple(site("gun", "butt").at, [0, 0.024 - 0.071, 0], "butt site", 1e-9);
    assertTriple(site("gun", "slingRear").at, [0, 0.024 - 0.142, 0.05], "rear swivel follows butt and comb", 1e-9);
    const angle = (55 * Math.PI) / 180;
    assertTriple(
      site("gun", "match", { cock: 55 }).at,
      [-0.022, 0.012 * Math.cos(angle) + 0.06 * Math.sin(angle), (1.14 - 0.811) - 0.04 + 0.06 * Math.cos(angle) - 0.012 * Math.sin(angle)],
      "match at authored cock range", 1e-9,
    );
    assertTriple(site("gun", "trigger", { trigger: 0.009 }).at, [0, -0.045, 0.331], "authored trigger travel", 1e-9);
  });
});

test("StageMatchlock weighs a changed gun by its matter and a stated one as stated", () => {
  const stated = readPartProducts(compiler, AutoMovieArchetypeStageMatchlock.part({ length: 1.2, kg: 5 }));
  assert.ok(Math.abs(stated.weight!.mass - 5) <= 1e-9, "stated mass");
  const pan = (height: number) => AutoMovieArchetypeStageMatchlock.part({ lock: { pan: { width: 0.02, height, depth: 0.03 } } });
  const own = readPartProducts(compiler, pan(0.008));
  const deeper = readPartProducts(compiler, pan(0.01));
  const more = 7850 * 0.02 * 0.03 * 0.002;
  assert.ok(Math.abs((deeper.weight!.mass - own.weight!.mass) - more) <= 1e-9, "pan mass delta");
  const bore = (value: number) => readPartProducts(compiler, AutoMovieArchetypeStageMatchlock.part({ build: { bore: value } }));
  const narrow = bore(0.014);
  const wide = bore(0.016);
  const less = 7850 * Math.PI * (0.008 * 0.008 - 0.007 * 0.007) * 0.811;
  assert.ok(Math.abs((narrow.weight!.mass - wide.weight!.mass) - less) <= 1e-6 * less, "matchlock bore mass delta");
});
