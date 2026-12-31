import { nclose, ulps } from "@automovie/config";
import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";
import { modelArithmetic } from "./modelArithmetic";

test("the same quotient scales a measure or compares it with a literal in its own units", () => {
  for (const unit of ["m", "kg", "degrees"] as const) {
    const fixed = { dimension: "fixed" };
    const half = { operator: "/", left: fixed, right: 2 } as const;
    const result = drawModel({
      family: "measure",
      units: { fixed: unit, half: unit, count: "", inverse: "", index: "" },
      fixed: { fixed: 9 },
      laws: {
        half,
        count: half,
        inverse: { operator: "/", left: 18, right: fixed },
        index: { function: "floor", of: half },
      },
    });
    assert.ok(result.success);
    const { count, inverse, index, half: size } = result.value.dimensions;
    assert.deepEqual([count, inverse, index, size], [4.5, 2, 4, 4.5]);
    const measures = new Map<object, ReturnType<typeof modelArithmetic>>();
    let reads: number = 0;
    const read = () => {
      ++reads;
      return { value: 9, unit };
    };
    assert.equal(modelArithmetic(half, read, [], measures, "").unit, "");
    assert.equal(modelArithmetic(half, read, [], measures, unit).unit, unit);
    assert.equal(reads, 1);
  }
});

test("ratios preserve named dimensions and report incompatible and zero divisors in order", () => {
  const length = { dimension: "length" };
  const result = drawModel({
    family: "dimensions",
    units: { length: "m", mass: "kg", mixed: "", zero: "" },
    fixed: { length: 3, mass: 5 },
    laws: {
      mixed: { operator: "/", left: length, right: { dimension: "mass" } },
      zero: { operator: "/", left: length, right: 0 },
    },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["laws", "mixed"], ["laws", "zero"]]);
});

test("a measured area and a product of lengths both determine a chord in metres", (): void => {
  const wing: IAutoMovieModelDraw = {
    family: "wing",
    units: { span: "m", width: "m", area: "m2", chord: "m", aspect: "" },
    fixed: { span: 8, width: 2 },
    laws: {
      chord: { operator: "/", left: { dimension: "area" }, right: { dimension: "span" } },
      aspect: { operator: "/", left: { dimension: "span" }, right: { dimension: "chord" } },
    },
  };
  const measured: ReturnType<typeof drawModel> = drawModel({
    ...wing, bands: { area: { value: 32, unit: "m2", source: { type: "estimate", reason: "planform" } } },
  });
  assert.ok(measured.success);
  assert.equal(measured.value.dimensions.chord, 4);
  assert.equal(measured.value.dimensions.aspect, 2);
  const rectangular: ReturnType<typeof drawModel> = drawModel({
    ...wing, laws: { ...wing.laws, area: { operator: "*", left: { dimension: "span" }, right: { dimension: "width" } } },
  });
  assert.ok(rectangular.success);
  assert.equal(rectangular.value.dimensions.area, 16);
  assert.equal(rectangular.value.dimensions.chord, 2);
  assert.equal(rectangular.value.dimensions.aspect, 4);
});

test("a density, a volume and the sheet and bar masses between them agree", (): void => {
  const quantity = (dimension: string): IAutoMovieModelDeclaration.IQuantity => ({ dimension });
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "plank",
    units: {
      length: "m", section: "m2", wood: "kg/m3", volume: "m3", mass: "kg", bar: "kg/m", sheet: "kg/m2",
      panel: "kg", again: "kg/m3", displaced: "m3",
    },
    fixed: { length: 2, section: 3, wood: 500 },
    laws: {
      volume: { operator: "*", left: quantity("section"), right: quantity("length") },
      mass: { operator: "*", left: quantity("wood"), right: quantity("volume") },
      bar: { operator: "*", left: quantity("wood"), right: quantity("section") },
      sheet: { operator: "*", left: quantity("wood"), right: quantity("length") },
      panel: { operator: "*", left: quantity("sheet"), right: quantity("section") },
      again: { operator: "/", left: quantity("mass"), right: quantity("volume") },
      displaced: { operator: "/", left: quantity("mass"), right: quantity("wood") },
    },
  });
  assert.ok(result.success);
  const { volume, mass, bar, sheet, panel, again, displaced } = result.value.dimensions;
  assert.deepEqual([volume, mass, bar, sheet, panel, again, displaced], [6, 3000, 1500, 1000, 3000, 500, 6]);
});

test("area arithmetic rejects untyped numerators, incompatible dimensions and invalid divisors", (): void => {
  const span: IAutoMovieModelDeclaration.IQuantity = { dimension: "span" };
  const area: IAutoMovieModelDeclaration.IQuantity = { dimension: "area" };
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "wing",
    units: {
      span: "m", area: "m2", ratio: "", zero: "m", huge: "m",
      add: "m", literal: "m", mismatch: "m", overflow: "m2", product: "m2", scalar: "m", singular: "m",
    },
    fixed: { span: 2, area: 8, ratio: 8, zero: 0, huge: Number.MAX_VALUE },
    laws: {
      add: { operator: "+", left: area, right: span },
      literal: { operator: "/", left: 8, right: span },
      mismatch: { operator: "*", left: span, right: span },
      overflow: { operator: "*", left: { dimension: "huge" }, right: span },
      product: { operator: "*", left: area, right: span },
      scalar: { operator: "/", left: { dimension: "ratio" }, right: span },
      singular: { operator: "/", left: area, right: { dimension: "zero" } },
    },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments), [
    ["laws", "add"], ["laws", "literal"], ["laws", "mismatch"], ["laws", "overflow"],
    ["laws", "product"], ["laws", "scalar"], ["laws", "singular"],
  ]);
});

test("a formula takes roots, powers and angles with their units", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "sail",
    units: {
      area: "m2", boom: "m", turn: "degrees", load: "m3", side: "m", edge: "m", rise: "m", lean: "degrees",
      square: "m2", decay: "",
    },
    fixed: { area: 9, boom: 2, turn: 120, load: 8 },
    laws: {
      side: { function: "sqrt", of: { dimension: "area" } },
      edge: { function: "cbrt", of: { dimension: "load" } },
      rise: { operator: "*", left: { dimension: "boom" }, right: { function: "cos", of: { dimension: "turn" } } },
      lean: { function: "acos", of: { operator: "/", left: { dimension: "rise" }, right: { dimension: "boom" } } },
      square: { operator: "^", left: { dimension: "boom" }, right: 2 },
      decay: { function: "exp", of: { function: "ln", of: { operator: "/", left: { dimension: "area" }, right: { dimension: "square" } } } },
    },
  };
  const result: ReturnType<typeof drawModel> = drawModel(input);
  assert.ok(result.success);
  const { side, edge, rise, lean, square, decay } = result.value.dimensions;
  assert.deepEqual([side, edge, square], [3, 2, 4]);
  assert.ok(nclose(rise!, -1, ulps(1, 4, "double")));
  assert.ok(nclose(lean!, 120, ulps(120, 8, "double")));
  assert.ok(nclose(decay!, 2.25, ulps(2.25, 8, "double")));
});

test("a formula tells a root without a unit, an angle that is none and a value outside a function", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "sail",
    units: { boom: "m", ratio: "", angle: "degrees", arc: "degrees", length: "m", log: "", power: "", root: "m", sine: "" },
    fixed: { boom: 2, ratio: -2, angle: 30 },
    laws: {
      arc: { function: "asin", of: { dimension: "ratio" } },
      length: { operator: "^", left: { dimension: "boom" }, right: { dimension: "angle" } },
      log: { function: "ln", of: { dimension: "ratio" } },
      power: { operator: "^", left: { dimension: "ratio" }, right: 0.5 },
      root: { function: "sqrt", of: { dimension: "boom" } },
      sine: { function: "sin", of: { dimension: "boom" } },
    },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments), [
    ["laws", "arc"], ["laws", "length"], ["laws", "log"], ["laws", "power"], ["laws", "root"], ["laws", "sine"],
  ]);
});
