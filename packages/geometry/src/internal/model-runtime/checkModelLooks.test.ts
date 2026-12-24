import type { IAutoMovieModelSubstance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { checkModelLooks } from "./checkModelLooks";
import { checkModelMaterials } from "./checkModelMaterials";

const cube = { type: "box", width: 1, depth: 1, height: 1 } as const;
const slate: IAutoMovieModelSubstance = { id: "slate", appearance: { color: "#334455", roughness: 0.6, source: "test" } };

function warn(input: Partial<IModelInput>): ModelIssues["warnings"] {
  const model: IModelInput = {
    id: "model", family: "box", name: "box", stands: false, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [], connections: [], sites: [], joints: [], materials: [], images: [], fragments: [], lines: [], physics: null,
    ...input,
  };
  const issues: ModelIssues = new ModelIssues();
  checkModelLooks(model, checkModelMaterials(model, new Map(), issues), issues);
  assert.deepEqual(issues.errors, []);
  return issues.warnings;
}

test("a look that nobody states is warned of once for each field and material", () => {
  const warnings = warn({
    parts: [
      { id: "stated", shape: cube, color: "#ffffff", roughness: 0.4, surface: "wood" },
      { id: "seat", shape: cube, color: "#ffffff", surface: "wood" },
      { id: "back", shape: cube, surface: "wood" },
      { id: "foot", shape: cube },
    ],
  });
  assert.deepEqual(warnings.map(({ severity, segments, value }) => [severity, segments, value]), [
    ["warning", ["parts", 1, "roughness"], "wood"],
    ["warning", ["parts", 2, "color"], "wood"],
    ["warning", ["parts", 3, "color"], null],
    ["warning", ["parts", 3, "roughness"], null],
  ]);
  assert.match(warnings[0]!.reason, /^No roughness is stated by the material wood or by seat, back\. Drawn with 0\.8/);
  assert.match(warnings[2]!.reason, /^No color is stated by foot\. Drawn with #808080/);
});

test("a line is asked for its colour and its roughness", () => {
  const line = { from: { part: null }, to: { part: null, offset: { x: 1, y: 0, z: 0 } }, radius: 0.01 } as const;
  const warnings = warn({ lines: [
    { id: "stated", ...line, color: "#ffffff", roughness: 0.3 }, { id: "bare", ...line }, { id: "coloured", ...line, color: "#ffffff" },
  ] });
  assert.deepEqual(warnings.map(({ segments }) => segments), [["lines", 1, "color"], ["lines", 1, "roughness"]]);
  assert.match(warnings[1]!.reason, /^No roughness is stated by bare, coloured\. Drawn with 0\.8/);
});

test("a look stated by the material, the model's own material or an image is no matter of warning", () => {
  assert.deepEqual(warn({ parts: [{ id: "tile", shape: cube, surface: slate }] }), []);
  assert.deepEqual(warn({ parts: [{ id: "tile", shape: cube }], physics: { mass: 1, material: slate } }), []);
  assert.deepEqual(warn({ parts: [{ id: "tile", shape: cube, material: "paint" }] }), []);
  assert.deepEqual(warn({ parts: [{ id: "tile", shape: cube, roughness: 0.5, texture: { image: "tile" } }] }), []);
});
