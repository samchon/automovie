import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateFigures } from "./evaluateFigures";

const garment = { name: "band", pieces: [], seams: [], density: null };

test("a ratio checks both operands and keeps independent figures after a failed division", () => {
  const ratio = (numerator: IAutoMovieGarmentDeclaration.Formula, denominator: IAutoMovieGarmentDeclaration.Formula): IAutoMovieGarmentDeclaration.Formula =>
    ({ type: "quotient", numerator, denominator });
  const result = evaluateFigures({
    garment: { ...garment, figures: [
      { id: "span", value: 6 },
      { id: "scaled", value: ratio("span", { type: "sum", values: [1, -3] }) },
      { id: "missing", value: ratio("a", "b") },
      { id: "singular", value: ratio(0, 0) },
      { id: "dependent", value: ratio("singular", 2) },
      { id: "overflow", value: ratio(Number.MAX_VALUE, 0.5) },
      { id: "kept", value: ratio(0, 2) },
    ] },
    sections: {},
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments }) => [kind, segments]), [
    ["reference", ["figures", 2, "value", "numerator"]],
    ["reference", ["figures", 2, "value", "denominator"]],
    ["range", ["figures", 3, "value", "denominator"]],
    ["range", ["figures", 5, "value"]],
  ]);
  assert.deepEqual([...result.value], [["span", 6], ["scaled", -3], ["kept", 0]]);
});

test("a formula that overflows on its way has no value and says so", () => {
  for (const value of [
    { type: "product", values: [1e308, 1e308, 0] },
    { type: "sum", values: [{ type: "sum", values: [1e308, 1e308, -1e308] }, 1] },
    { type: "sum", values: [{ type: "product", values: [1e200, 1e200] }, { type: "product", values: [-1e200, 1e200] }] },
  ] satisfies IAutoMovieGarmentDeclaration.Formula[]) {
    const result = evaluateFigures({
      garment: { ...garment, figures: [{ id: "width", value }, { id: "kept", value: { type: "product", values: [1e154, 1e154, 0] } }] },
      sections: {},
    });
    assert.ok(!result.success);
    assert.ok(result.errors.every(({ kind, segments }) => kind === "range" && segments[1] === 0));
    assert.equal(result.value?.has("width"), false);
    assert.equal(result.value?.get("kept"), 0);
  }
});

test("a measurement that figures share is read once per cut", () => {
  let reads = 0;
  let value: IAutoMovieGarmentDeclaration.Formula = { type: "section", section: "waist", arc: "frontLeft" };
  for (let i = 0; i < 10; ++i) value = { type: "sum", values: [value, value] };
  for (const length of [0.125, 0.25]) {
    const result = evaluateFigures({
      garment: { ...garment, figures: [{ id: "width", value }, { id: "again", value }] },
      sections: { waist: {
        center: { x: 0, y: 1, z: 0 }, get frontLeft() { ++reads; return length; },
        frontRight: 0.1, backLeft: 0.1, backRight: 0.1,
      } },
    });
    assert.ok(result.success);
    assert.equal(result.value.get("width"), 1024 * length);
    assert.equal(result.value.get("again"), 1024 * length);
  }
  assert.equal(reads, 2);
});

test("shared faults keep each path and a later declaration can resolve the reference", () => {
  const pair: IAutoMovieGarmentDeclaration.Formula = { type: "sum", values: ["width", 1] };
  const result = evaluateFigures({
    garment: { ...garment, figures: [
      { id: "early", value: { type: "sum", values: [pair, pair] } },
      { id: "width", value: 2 }, { id: "late", value: pair },
    ] },
    sections: {},
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [
    ["figures", 0, "value", "values", 0, "values", 0],
    ["figures", 0, "value", "values", 1, "values", 0],
  ]);
  assert.equal(result.value?.get("late"), 3);
  assert.equal(result.value?.has("early"), false);
});
