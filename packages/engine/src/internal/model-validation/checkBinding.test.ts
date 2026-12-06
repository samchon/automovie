import type { IAutoMovieMaterial, IAutoMovieModelPart, IAutoMovieTextureReference, IAutoMovieViolationCollector } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { checkBinding } from "./checkBinding";

/** Run one binding over a 2 m by 0.5 m surface; faults are [level, path, value, overshoot]. */
function check(binding: object): unknown[][] {
  const items: unknown[][] = [];
  const out = {
    push: (_: unknown, path: unknown, __: unknown, value: unknown, overshoot: unknown): void => void items.push(["error", path, value, overshoot]),
    warn: (_: unknown, path: unknown, __: unknown, value: unknown, overshoot: unknown): void => void items.push(["warning", path, value, overshoot]),
  };
  checkBinding({
    binding: binding as IAutoMovieTextureReference,
    slot: "baseColorTexture",
    span: { u: 2, v: 0.5 },
    part: { id: "plank" } as IAutoMovieModelPart,
    material: { id: "oak" } as IAutoMovieMaterial,
    path: "$model.parts[0]",
    out: out as unknown as IAutoMovieViolationCollector,
  });
  return items;
}

describe("checkBinding", (): void => {
  test("source UVs, or no declared source, are not compared with the surface", (): void => {
    assert.deepEqual(check({}), []);
    assert.deepEqual(check({ coordinateSource: "source-uv" }), []);
  });

  test("a normalized set spanning more than one is an error on that axis", (): void => {
    assert.deepEqual(check({ coordinateSource: "normalized" }), [["error", "$model.parts[0].material.baseColorTexture.u", 2, 1]]);
  });

  test("a surface-metres tile larger than the surface warns by its overshoot", (): void => {
    // Scale 0.25 claims a 4 m tile: past the 2 m u span and the 0.5 m v span.
    assert.deepEqual(check({ coordinateSource: "surface-metres", transform: { scale: { x: 0.25, y: -0.25 } } }), [
      ["warning", "$model.parts[0].material.baseColorTexture.u", 4, 2],
      ["warning", "$model.parts[0].material.baseColorTexture.v", 4, 3.5],
    ]);
  });

  test("a tile within the span, a clamped axis, or no or zero scale is accepted", (): void => {
    assert.deepEqual(check({ coordinateSource: "surface-metres", transform: { scale: { x: 0.5, y: 2 } } }), []);
    assert.deepEqual(check({ coordinateSource: "surface-metres", transform: { scale: { x: 0.25, y: 0.25 } }, sampler: { wrapS: "clamp", wrapT: "clamp" } }), []);
    assert.deepEqual(check({ coordinateSource: "surface-metres" }), []);
    assert.deepEqual(check({ coordinateSource: "surface-metres", transform: { scale: { x: 0, y: 0 } } }), []);
  });
});
