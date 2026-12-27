import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieModel, IAutoMovieModelPart } from "@automovie/interface";

import { pairs } from "./pairs";
import { placeForm } from "./placeForm";

const part = (id: string, x: number): IAutoMovieModelPart => ({
  id,
  name: null,
  geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
  material: null,
  attachedBone: null,
  transform: { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
});
const model = (parts: IAutoMovieModelPart[]): IAutoMovieModel => ({
  id: "pair",
  name: null,
  origin: "generated",
  parts,
  body: null,
  materials: [],
  asset: null,
});
// Two unit cubes centred at x = -2 and x = +2, with the gap between them empty.
const TWO: IAutoMovieModel = model([part("left", -2), part("right", 2)]);

describe("pairs", (): void => {
  test("reports only the pairs whose relation or gap departs from the expectation", (): void => {
    const placed = placeForm(TWO);
    assert.deepEqual(pairs(placed, [{ part: "left", other: "right", relation: "apart", gap: { min: 2.9, max: 3.1 } }], 0.01), []);
    const findings = pairs(placed, [
      { part: "right", other: "left", relation: "touching" },
      { part: "left", other: "right", relation: "apart", gap: { min: 0, max: 1 } },
    ], 0.01);
    assert.equal(findings.length, 2);
    assert.deepEqual(findings.map((finding) => [finding.field, finding.subject]), [["pairs", "form"], ["pairs", "form"]]);
  });
});
