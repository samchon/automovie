import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieMesh } from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("mesh depth sampler owns its input snapshot and distinguishes empty, flat and out-of-range samples", (): void => {
  const create = AutoMovieEngineGeometry.createMeshDepthSampler;
  function fixture(
    positions: number[],
    indices: number[] | null = null,
  ): IAutoMovieMesh {
    return {
      positions,
      indices,
      normals: null,
      uvs: null,
      skin: null,
    };
  }
  const mesh = fixture(
    [0, 0, 0, 1, 0, 1, 0, 1, 2, 0, 0, 4, 0, 1, 6, 1, 0, 5],
    [0, 1, 2, 3, 4, 5],
  );
  const sampler = create(mesh, "z");
  const point = { minimum: 0.75, maximum: 4.75 };
  assert.deepStrictEqual(
    [sampler(0.25, 0.25), sampler(0.5, 0.5), sampler(1, 1)],
    [point, { minimum: 1.5, maximum: 5.5 }, null],
    "the affine sheets and their shared edge",
  );
  mesh.positions.fill(1234);
  assert.deepStrictEqual(sampler(0.25, 0.25), point, "copied geometry");
  const empty = create(fixture([], []), "z");
  const flat = create(fixture([0, 0, 0, 1, 0, 1, 2, 0, 0]), "z");
  assert.deepStrictEqual(
    [empty(0, 0), flat(0.5, 0)],
    [null, null],
    "no projected faces",
  );

  const maximum: number = Number.MAX_VALUE;
  const constant = create(
    fixture([0, 0, maximum, 1, 0, maximum, 0, 1, maximum]),
    "z",
  );
  assert.deepStrictEqual(
    constant(0.5, 0.5),
    {
    minimum: maximum,
    maximum,
  },
    "finite maximum depth",
  );
  const invalid: [string, () => unknown, string][] = [
    [
      "unrepresentable projection",
      () =>
        create(fixture([-maximum, 0, 0, maximum, 0, 0, -maximum, 0, 1]), "z"),
      "Projected triangle arithmetic",
    ],
    [
      "unrepresentable extent",
      () =>
        create(
          fixture([
            -1.2e308, 0, 0, -1e308, 0, 0, -1.2e308, 1, 0, 1e308, 0, 0, 1.2e308,
            0, 0, 1e308, 1, 0,
          ]),
          "z",
        ),
      "Projected mesh extent",
    ],
  ];
  assert.deepStrictEqual(
    invalid
      .filter(([, attempt, message]) => !throwsError(attempt, message))
      .map(([name]) => name),
    [],
    "invalid query, mesh or projection",
  );
});
