import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMaterialWear } from "@automovie/interface";

import { validateMaterialWear } from "./validateMaterialWear";

const paths = (wear: object | undefined): string[] => {
  const out = new AutoMovieGeometryViolationCollector();
  validateMaterialWear(wear && { angle: 30, ...wear } as IAutoMovieMaterialWear | undefined, "$w", out);
  return out.items.map((item) => item.path);
};

const layer = { color: { r: 0.4, g: 0.3, b: 0.2, a: null, hex: null }, roughness: 0.8, width: 0.01, amount: 1 };
const convex = [{ ...layer, at: "convex" }];

describe("validateMaterialWear", (): void => {
  test("absent wear, or wear of any layers in any order, is admitted", (): void => {
    assert.deepEqual(paths(undefined), []);
    assert.deepEqual(paths({ seed: 0, layers: convex }), []);
    assert.deepEqual(paths({
      seed: 4294967295,
      layers: [
        ...["concave", "facing", "everywhere", "concave"].map((at) => ({ ...layer, at })),
        { ...layer, at: "facing", toward: { x: 1, y: 0, z: 0 } },
      ],
    }), []);
  });

  test("the seed is a 32-bit unsigned value", (): void => {
    assert.deepEqual(paths({ seed: -1, layers: convex }), ["$w.seed"]);
    assert.deepEqual(paths({ seed: 4294967296, layers: convex }), ["$w.seed"]);
  });

  test("the angle of a worn edge lies between a flat and a folded surface", (): void => {
    assert.deepEqual([0, 0.5, 179, 180].map((angle) => paths({ seed: 0, angle, layers: convex })), [["$w.angle"], [], [], ["$w.angle"]]);
  });

  test("wear needs at least one layer", (): void => {
    assert.deepEqual(paths({ seed: 0, layers: [] }), ["$w.layers"]);
  });

  test("each layer's direction, roughness, width and amount are bounded", (): void => {
    assert.deepEqual(
      paths({ seed: 0, layers: [...convex, { ...layer, at: "facing", toward: { x: 0, y: 0, z: 0 }, roughness: 1.5, width: 0, amount: 0 }] }),
      ["$w.layers[1].toward", "$w.layers[1].roughness", "$w.layers[1].width", "$w.layers[1].amount"],
    );
    assert.deepEqual(paths({ seed: 0, layers: [{ ...layer, at: "convex", amount: 1.01 }] }), ["$w.layers[0].amount"]);
    const noise = { layer: 0, octaves: 0, lacunarity: 2, gain: 0 };
    assert.deepEqual(paths({ seed: 0, layers: [{ ...layer, at: "convex", noise }] }), ["$w.layers[0].noise.octaves", "$w.layers[0].noise.gain"]);
  });
});
