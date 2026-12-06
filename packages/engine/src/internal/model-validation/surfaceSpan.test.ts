import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { surfaceSpan } from "./surfaceSpan";

const mesh = (uvs: number[] | null): IAutoMovieModelPart =>
  ({ geometry: { type: "mesh", mesh: { uvs } } }) as unknown as IAutoMovieModelPart;

describe("surfaceSpan", (): void => {
  test("spans the UV bounding box of a mesh", (): void => {
    assert.deepEqual(surfaceSpan(mesh([0.25, 0.5, 0.75, 0, 0.5, 1])), { u: 0.5, v: 1 });
  });

  test("a primitive, missing or degenerate UVs have no span", (): void => {
    assert.equal(surfaceSpan({ geometry: { type: "box" } } as unknown as IAutoMovieModelPart), null);
    assert.equal(surfaceSpan(mesh(null)), null);
    assert.equal(surfaceSpan(mesh([0.5])), null);
    // A line in UV space has no area on one axis.
    assert.equal(surfaceSpan(mesh([0, 0, 1, 0])), null);
  });

  test("a trailing unpaired coordinate is ignored", (): void => {
    assert.deepEqual(surfaceSpan(mesh([0, 0, 1, 2, 9])), { u: 1, v: 2 });
  });
});
