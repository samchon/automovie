import type { IAutoMovieMaterialWear } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateMaterialWear } from "./validateMaterialWear";

const paths = (wear: object | undefined): string[] => {
  const out = new AutoMovieEngineViolationCollector();
  validateMaterialWear(wear as IAutoMovieMaterialWear | undefined, "$w", out);
  return out.items.map((item) => item.path);
};

const layer = { color: { r: 0.4, g: 0.3, b: 0.2, a: null, hex: null }, roughness: 0.8, width: 0.01, amount: 1 };

describe("validateMaterialWear", (): void => {
  test("absent wear, or wear with an edge, a grime or both layers, is admitted", (): void => {
    assert.deepEqual(paths(undefined), []);
    assert.deepEqual(paths({ seed: 0, edge: layer }), []);
    assert.deepEqual(paths({ seed: 4294967295, grime: layer }), []);
    assert.deepEqual(paths({ seed: 7, edge: layer, grime: layer }), []);
  });

  test("the seed is a 32-bit unsigned value", (): void => {
    assert.deepEqual(paths({ seed: -1, edge: layer }), ["$w.seed"]);
    assert.deepEqual(paths({ seed: 4294967296, edge: layer }), ["$w.seed"]);
  });

  test("wear needs at least one layer", (): void => {
    assert.deepEqual(paths({ seed: 0 }), ["$w"]);
  });

  test("each layer's roughness, width and amount are bounded", (): void => {
    assert.deepEqual(
      paths({ seed: 0, grime: { ...layer, roughness: 1.5, width: 0, amount: 0 } }),
      ["$w.grime.roughness", "$w.grime.width", "$w.grime.amount"],
    );
    assert.deepEqual(paths({ seed: 0, edge: { ...layer, amount: 1.01 } }), ["$w.edge.amount"]);
  });
});
