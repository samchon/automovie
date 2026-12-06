import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieMesh } from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("mesh sequence separates overlapping members along the authored axis and leaves other axes intact", (): void => {
  function plane(z: number, x: number = 0): IAutoMovieMesh {
    return {
      positions: [x - 1, -1, z, x + 1, -1, z, x, 1, z],
      indices: [0, 1, 2],
      normals: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uvs: null,
      skin: null,
    };
  }

  for (const [axis, depth] of [
    ["x", 0],
    ["y", 1],
    ["z", 2],
  ] satisfies ["x" | "y" | "z", number][]) {
    const meshes: IAutoMovieMesh[] = [0, -1, 1].map(
      (z: number): IAutoMovieMesh => {
        const mesh: IAutoMovieMesh = plane(z);
        const p: number[] = mesh.positions;
        mesh.positions = [0, 1, 2].flatMap((i: number): number[] => {
          const [u, v, d] = [p[3 * i]!, p[3 * i + 1]!, p[3 * i + 2]!];
          return axis === "x"
            ? [d, u, v]
            : axis === "y"
              ? [v, d, u]
              : [u, v, d];
        });
        return mesh;
      },
    );
    const before: string = JSON.stringify(meshes);
    const result: IAutoMovieMesh[] =
      AutoMovieEngineGeometry.separateMeshSequence(meshes, axis, 0.2);
    assert.deepStrictEqual(
      JSON.stringify(meshes),
      before,
      `${axis} input kept`,
    );
    [-0.6, -0.4, 1.6].forEach((target: number, j: number): void => {
      const out: IAutoMovieMesh = result[j]!;
      assert(
        out.positions.every((v: number, i: number): boolean =>
          i % 3 === depth
            ? Math.abs(v - target) < 1e-12
            : v === meshes[j]!.positions[i],
        ),
        `${axis}/${j} placed`,
      );
      assert.deepStrictEqual(
        out.normals,
        meshes[j]!.normals,
        `${axis}/${j} normals`,
      );
      assert(
        out !== meshes[j] && out.positions !== meshes[j]!.positions,
        `${axis}/${j} owned`,
      );
    });
  }

  const apart: IAutoMovieMesh[] = AutoMovieEngineGeometry.separateMeshSequence(
    [plane(0), plane(-20, 10), plane(-1)],
    "z",
    0.2,
  );
  assert(
    Math.abs(apart[2]!.positions[2]! - apart[0]!.positions[2]! - 0.2) < 1e-12,
    "first and last",
  );

  const clear: IAutoMovieMesh[] = [plane(0), plane(1)];
  assert.deepStrictEqual(
    AutoMovieEngineGeometry.separateMeshSequence(clear, "z"),
    clear,
    "separated",
  );
  assert.deepStrictEqual(
    AutoMovieEngineGeometry.separateMeshSequence([clear[0]!], "z"),
    [clear[0]!],
    "single",
  );
  assert.deepStrictEqual(
    AutoMovieEngineGeometry.separateMeshSequence([], "z"),
    [],
    "empty",
  );
  const vast: IAutoMovieMesh = {
    ...plane(5),
    positions: [-1e200, -1e200, 5, 1e200, -1e200, 5, 0, 1e200, 5],
  };
  assert.deepStrictEqual(
    AutoMovieEngineGeometry.separateMeshSequence([plane(0), vast], "z"),
    [plane(0), vast],
    "vast",
  );

  for (const [label, run, message] of [
    [
      "gap -1",
      (): unknown => AutoMovieEngineGeometry.separateMeshSequence([], "z", -1),
      "clearance",
    ],
    [
      "malformed",
      (): unknown =>
        AutoMovieEngineGeometry.separateMeshSequence(
          [{ ...plane(0), positions: [0] }],
          "z",
        ),
      "triangle buffers",
    ],
    [
      "travel",
      (): unknown =>
        AutoMovieEngineGeometry.separateMeshSequence(
          [plane(0), plane(-1e308)],
          "z",
          1e308,
        ),
      "translation",
    ],
    [
      "positions",
      (): unknown =>
        AutoMovieEngineGeometry.separateMeshSequence(
          [plane(0), plane(-1e308), plane(1.7e308, 10)],
          "z",
        ),
      "positions",
    ],
  ] satisfies [string, () => unknown, string][])
    assert(throwsError(run, message), label);
});
