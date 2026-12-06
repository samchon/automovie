import type {
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasTessellation64,
} from "@automovie/interface";

import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineCurve } from "../index";

test("rejects invalid bicubic control addresses before tessellation", (): void => {
  const engine = AutoMovieEngineCurve;
  const ids = Array.from({ length: 16 }, (_, index) => index);
  const plane = ids.map(
    (id): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)],
  );
  const input: IAutoMovieBicubicAtlasTessellation64.IInput = {
    topologyDomain: "direct-address-admission",
    controlsMm: [...plane, ...plane],
    patches: [
      { id: "first", controlIds: ids },
      { id: "independent", controlIds: ids.map((id) => id + 16) },
    ],
    toleranceMm: 0.01,
    maxCells: 2,
    maxVerticesPerChunk: 4,
  };
  const sides = [
    [0, 1, 2, 3],
    [3, 7, 11, 15],
    [12, 13, 14, 15],
    [0, 4, 8, 12],
  ] as const;
  const corners = [
    [0, 0, 0],
    [1, 0, 3],
    [1, 1, 15],
    [0, 1, 12],
  ] as const;
  function summarize(value: IAutoMovieBicubicAtlasTessellation64.IInput) {
    const stream = engine.tessellateBicubicAtlas64(value);
    const indicesByPatch = new Map<string, number>();
    let next = stream.next();
    while (!next.done) {
      const { patch, indices } = next.value;
      indicesByPatch.set(
        patch,
        (indicesByPatch.get(patch) ?? 0) + indices.length,
      );
      next = stream.next();
    }
    return {
      indexCounts: value.patches.map(({ id }) => indicesByPatch.get(id) ?? 0),
      summary: next.value,
    };
  }
  assert.deepEqual(
    engine
      .bicubicAtlasPlan64(input, sides, corners)
      .plans.map((plan) => plan.cells.length),
    [1, 1],
    "one affine cell per patch",
  );
  assert.deepEqual(
    summarize(input).indexCounts,
    [6, 6],
    "two triangles per affine patch",
  );
  const invalidAddress: IAutoMovieBicubicAtlasTessellation64.IInput = {
    ...input,
    patches: [
      { id: "first", controlIds: [32, ...ids.slice(1)] },
      input.patches[1]!,
    ],
  };
  assert.equal(
    throwsError(
      () => engine.tessellateBicubicAtlas64(invalidAddress).next(),
      "must index the declared registry",
    ),
    true,
    "out-of-range patch address terminates before yield",
  );
  const authority = { id: "edge", controlIds: [0, 1, 2, 3] } as const;
  const bound: IAutoMovieBicubicAtlasTessellation64.IInput = {
    ...input,
    boundaryAuthorities: [authority],
    boundaryBindings: [
      {
        patch: "first",
        side: 0,
        authority: "edge",
        start: 0,
        end: 1,
        normalFan: "face",
      },
    ],
  };
  assert.deepEqual(
    engine.prepareBicubicAtlasBoundary64(bound, sides).bindings.size,
    1,
    "exact canonical boundary identity",
  );
  const invalidAuthority: IAutoMovieBicubicAtlasTessellation64.IInput = {
    ...bound,
    boundaryAuthorities: [{ ...authority, controlIds: [32, 1, 2, 3] }],
  };
  assert.equal(
    throwsError(
      () => engine.prepareBicubicAtlasBoundary64(invalidAuthority, sides),
      "four valid controls",
    ),
    true,
    "out-of-range boundary owner address refuses directly",
  );
  assert.equal(
    throwsError(
      () => engine.tessellateBicubicAtlas64(invalidAuthority).next(),
      "four valid controls",
    ),
    true,
    "out-of-range boundary owner address terminates before yield",
  );
});
