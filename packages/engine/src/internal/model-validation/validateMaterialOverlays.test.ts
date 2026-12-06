import type { IAutoMovieMaterialOverlay } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateMaterialOverlays } from "./validateMaterialOverlays";

const paths = (overlays: object[] | undefined): string[] => {
  const out = new AutoMovieEngineViolationCollector();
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

  test("at most four overlays", (): void => {
    assert.deepEqual(paths(Array.from({ length: 4 }, () => ({ strength: 0.5 }))), []);
    assert.deepEqual(paths(Array.from({ length: 5 }, () => ({ strength: 0.5 }))), ["$o"]);
  });

  test("strength and roughness lie in [0, 1]; factor and normal scale are nonnegative", (): void => {
    assert.deepEqual(
      paths([{ strength: 1.5, roughness: -0.1, colorFactor: { r: -1, g: 0, b: 0 }, normalScale: -2 }]),
      ["$o[0].strength", "$o[0].roughness", "$o[0].colorFactor.r", "$o[0].normalScale"],
    );
  });
});
