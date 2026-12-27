import type { IAutoMovieGarmentDeclaration as Garment } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateFigures } from "./evaluateFigures";

const garment = { name: "band", pieces: [], seams: [], density: null };

test("a shared measurement is read once per figure and again for the next cut", () => {
  let reads = 0;
  let value: Garment.Formula = { type: "section", section: "waist", arc: "frontLeft" };
  for (let i = 0; i < 10; ++i) value = { type: "sum", values: [value, value] };
  for (const length of [0.125, 0.25]) {
    const result = evaluateFigures({
      garment: { ...garment, figures: [{ id: "width", value }] },
      sections: { waist: {
        center: { x: 0, y: 1, z: 0 }, get frontLeft() { ++reads; return length; },
        frontRight: 0.1, backLeft: 0.1, backRight: 0.1,
      } },
    });
    assert.ok(result.success);
    assert.equal(result.value.get("width"), 1024 * length);
  }
  assert.equal(reads, 2);
});

test("shared faults keep each path and a later declaration can resolve the reference", () => {
  const pair: Garment.Formula = { type: "sum", values: ["width", 1] };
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
