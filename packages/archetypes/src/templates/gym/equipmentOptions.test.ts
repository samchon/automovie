import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeBarbell } from "./AutoMovieArchetypeBarbell";
import { AutoMovieArchetypeBoxingGlove } from "./AutoMovieArchetypeBoxingGlove";
import { AutoMovieArchetypeCableMachine } from "./AutoMovieArchetypeCableMachine";
import { AutoMovieArchetypeCurlBar } from "./AutoMovieArchetypeCurlBar";
import { AutoMovieArchetypeJumpRope } from "./AutoMovieArchetypeJumpRope";
import { AutoMovieArchetypeResistanceBand } from "./AutoMovieArchetypeResistanceBand";
import { AutoMovieArchetypeRowingMachine } from "./AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeSled } from "./AutoMovieArchetypeSled";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";
import { AutoMovieArchetypeTrapBar } from "./AutoMovieArchetypeTrapBar";
import { AutoMovieArchetypeTrampoline } from "./AutoMovieArchetypeTrampoline";
import { AutoMovieArchetypeWoodenDummy } from "./AutoMovieArchetypeWoodenDummy";

test("specimens report missing sizes and keep authored dimensions", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [part, keys] of [
      [AutoMovieArchetypeBoxingGlove.part({ weight: "specimen" }), ["massKg"]],
      [AutoMovieArchetypeSled.part({ model: "specimen", length: 1.2 }), ["width", "height", "massKg"]],
      [AutoMovieArchetypeRowingMachine.part({ legs: "specimen" }), ["seatHeight", "massKg"]],
      [AutoMovieArchetypeJumpRope.part({ cable: "specimen", handle: "specimen" }), ["stock", "handleLength"]],
    ] as const) {
      const { errors } = readPartProducts(compiler, part);
      for (const key of keys)
        assert.ok(errors.some(({ path }) => path.includes(key)), JSON.stringify({ key, errors }));
    }
    for (const part of [
      AutoMovieArchetypeBoxingGlove.part({ weight: "specimen", massKg: 0.28 }),
      AutoMovieArchetypeRowingMachine.part({ legs: "specimen", seatHeight: 0.45, massKg: 32 }),
      AutoMovieArchetypeJumpRope.part({ cable: "specimen", stock: 2.8, handle: "specimen", handleLength: 0.17 }),
    ]) assert.deepEqual(readPartProducts(compiler, part).errors, []);
  } finally {
    compiler.close();
  }
});

test("the swing fits both legs and the half circle into the stated stock", () => {
  const compiler = new AutoMovieCompiler();
  try {
    const swing = { separation: 0.7, reach: 1.1 };
    const length = 0.35 * Math.PI + 1.5;
    const drawn = (stock: number) => readPartProducts(compiler, AutoMovieArchetypeJumpRope.part({ swing, stock }));
    assert.deepEqual(drawn(length + 0.01).errors, []);
    const { errors } = drawn(length - 0.01);
    assert.ok(errors.some(({ reason }) => reason.includes("available cable")), JSON.stringify(errors));
  } finally {
    compiler.close();
  }
});

test("a loop and a crossover report dimensions belonging to other handles", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const [part, key] of [
      [AutoMovieArchetypeResistanceBand.part({ kind: "loop", handleLength: 0.15 }), "handleLength"],
      [AutoMovieArchetypeCableMachine.part({ spacing: 1.8, hands: 0.3 }), "hands"],
      [AutoMovieArchetypeCableMachine.part({ spacing: 1.8, hand: 0.08 }), "hand"],
    ] as const) {
      const { errors } = readPartProducts(compiler, part);
      assert.ok(errors.some(({ path, reason }) => path.includes(key) || reason.includes(key)),
        JSON.stringify({ key, errors }));
    }
  } finally {
    compiler.close();
  }
});

test("a measured trampoline holds a sheet by four hems and leaves its centre free", () => {
  const cloth = { fabric: { bending: 0.002 }, source: "test cloth" };
  const bed = AutoMovieArchetypeTrampoline.part({ cloth });
  assert.equal(bed.controls?.dip, undefined);
  const result = AutoMovieGeometryModel.assemblePart({ id: "trampoline", root: AutoMovieArchetypePart.use(bed) });
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  const sheets = Object.values(result.value.model.yields);
  assert.equal(sheets.length, 1);
  const [sheet] = sheets;
  assert.ok(sheet?.type === "sheet");
  assert.equal(sheet.along, "z");
  assert.deepEqual(sheet.fabric, cloth.fabric);
  assert.equal(sheet.source, cloth.source);
  assert.equal(new Set(sheet.held).size, 4);
});

test("mirrors independently authored equal loads and keeps unequal sleeves separate", () => {
  const disc = (kg: number) => AutoMovieArchetypeSleeve.plate({
    outerDiameter: 0.45, boreDiameter: 0.052, thickness: 0.04, kg,
  });
  const compiler = new AutoMovieCompiler();
  try {
    for (const make of [AutoMovieArchetypeBarbell.part, AutoMovieArchetypeCurlBar.part, AutoMovieArchetypeTrapBar.part]) {
      const leftPlates = [{ key: "disc", part: disc(10) }];
      const equal = make({ leftPlates, rightPlates: [{ part: disc(10), key: "disc" }] });
      const unequal = make({ leftPlates, rightPlates: [{ part: disc(15), key: "disc" }] });
      const pair = readPartProducts(compiler, equal);
      const offset = readPartProducts(compiler, unequal);
      assert.deepEqual(pair.errors, []);
      assert.deepEqual(offset.errors, []);
      assert.ok(pair.symmetries?.length);
      assert.equal(offset.symmetries?.length ?? 0, 0);
      assert.ok(pair.weight && offset.weight);
      assert.ok(Math.abs(offset.weight.mass - pair.weight.mass - 5) < 1e-8);
    }
  } finally {
    compiler.close();
  }
});

test("both wooden slats bend with trunk give while the posts stay fixed", () => {
  const mount = AutoMovieArchetypeWoodenDummy.REFERENCE.mount;
  const fixed = AutoMovieArchetypeWoodenDummy.part({ mount });
  const moving = AutoMovieArchetypeWoodenDummy.part({ mount: { ...mount, give: 0.03 } });
  assert.equal(fixed.bends, undefined);
  assert.deepEqual(moving.bends, [
    { part: "trunk/slatUpper", by: "trunkGive", form: "cubic" },
    { part: "trunk/slatLower", by: "trunkGive", form: "cubic" },
  ]);
  const compiler = new AutoMovieCompiler();
  try {
    const bent = readPartProducts(compiler, moving, { trunkGive: 0.02 });
    const rigid = readPartProducts(compiler, fixed);
    assert.deepEqual(bent.errors, []);
    assert.deepEqual(rigid.errors, []);
    assert.equal(bent.couplings?.length, 16);
    assert.ok(bent.weight && rigid.weight);
    assert.ok(Math.abs(bent.weight.mass - rigid.weight.mass) < 1e-8);
  } finally {
    compiler.close();
  }
});
