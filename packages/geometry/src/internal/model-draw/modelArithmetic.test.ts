import type { IAutoMovieModelDeclaration, IAutoMovieModelDraw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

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
    ...wing, bands: { area: { minimum: 32, maximum: 32, unit: "m2", source: "planform" } },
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
