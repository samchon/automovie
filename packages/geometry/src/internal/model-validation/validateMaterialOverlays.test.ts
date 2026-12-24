import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMaterialOverlay } from "@automovie/interface";

import { validateMaterialOverlays } from "./validateMaterialOverlays";

const paths = (overlays: object[] | undefined): string[] => {
  const out = new AutoMovieGeometryViolationCollector();
  validateMaterialOverlays(overlays as IAutoMovieMaterialOverlay[] | undefined, "$o", out);
  return out.items.map((item) => item.path);
};

describe("validateMaterialOverlays", (): void => {
  test("no overlays, or in-range overlays, are admitted", (): void => {
    assert.deepEqual(paths(undefined), []);
    assert.deepEqual(
      paths([{ strength: 1, roughness: 0, colorFactor: { r: 2, g: 0, b: 1 }, normalScale: 3 }]),
      [],
    );
  });

  test("any number of overlays", (): void => {
    const wall: object[] = Array.from({ length: 12 }, () => ({ strength: 0.5 }));
    assert.deepEqual(paths(wall), []);
    assert.deepEqual(paths([...wall, { strength: 2 }]), ["$o[12].strength"]);
  });

  test("strength and roughness lie in [0, 1]; factor and normal scale are nonnegative", (): void => {
    assert.deepEqual(
      paths([{ strength: 1.5, roughness: -0.1, colorFactor: { r: -1, g: 0, b: 0 }, normalScale: -2 }]),
      ["$o[0].strength", "$o[0].roughness", "$o[0].colorFactor.r", "$o[0].normalScale"],
    );
  });
});
