import assert from "node:assert/strict";
import { test } from "vitest";

import { cutCoordinates } from "./cutCoordinates";

test("uses fitted coefficients on dimensions, chart distances and headings", () => {
  const values = new Map([["slope", -0.5], ["width", 4]]);
  const chart = {
    landmarks: new Map([["a", { x: 1, y: 2 }], ["b", { x: 4, y: 6 }]]),
    headings: new Map([["b", { x: 0, y: 1 }]]),
  };
  const { read } = cutCoordinates(values, chart);
  const measure = { at: 1, plus: { width: "slope" }, of: [
    { measure: "distance", from: "a", to: "b", times: "slope" },
    { measure: "heading", at: "b", times: "slope" },
  ] } as const;
  assert.equal(read(measure), -48.5);
  values.set("slope", 0.5);
  assert.equal(read(measure), 50.5);
  values.delete("slope");
  assert.throws(() => read(measure), /Missing figure slope/);
});
