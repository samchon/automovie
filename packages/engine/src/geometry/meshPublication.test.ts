import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshDefect,
  IAutoMovieMeshTransform,
} from "@automovie/interface";

import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("mesh publication", () => {
  test("transforms reflected winding and inverse normals without losing finite small coordinates", (): void => {
    const geometry = AutoMovieEngineGeometry;
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };

    const normalMesh: IAutoMovieMesh = {
      ...mesh,
      normals: [1, 0, 0, 1, 0, 0, 1, 0, 0],
      uvs: [0, 0, 1, 0, 0, 1],
    };
    const reflected = geometry.transformMesh(normalMesh, {
      scale: { x: -2, y: 3, z: 4 },
      translation: { x: 2, y: 0, z: 0 },
    });
    assert.deepStrictEqual(
      [reflected.positions, reflected.indices!],
      [
        [2, 0, 0, 0, 0, 0, 2, 3, 0],
        [0, 2, 1],
      ],
      "finite reflected position and index order",
    );
    assert.deepStrictEqual(
      [reflected.normals!, reflected.uvs!],
      [[-1, 0, 0, -1, 0, 0, -1, 0, 0], normalMesh.uvs!],
      "inverse normals and source chart",
    );
    assert.deepStrictEqual(
      geometry.transformMesh(normalMesh, {
        scale: { x: Number.MIN_VALUE, y: 1, z: 1 },
      }).normals,
      normalMesh.normals,
      "subnormal axis still gives a finite unit normal",
    );
    const tiny = Number.MIN_VALUE;
    const inverseSmall = geometry.transformMesh(
      { ...mesh, normals: [tiny, tiny, 0, tiny, tiny, 0, tiny, tiny, 0] },
      { scale: { x: 3, y: 1, z: 1 } },
    ).normals!;
    assert(
      Math.abs(inverseSmall[0]! - 1 / Math.sqrt(10)) < 1e-15 &&
        Math.abs(inverseSmall[1]! - 3 / Math.sqrt(10)) < 1e-15,
      "small reciprocal ratios retain their relative direction",
    );
    assert.deepStrictEqual(
      geometry.transformMesh(
        { ...mesh, normals: new Array<number>(9).fill(0) },
        {},
      ).normals,
      new Array<number>(9).fill(0),
      "finite zero normals stay zero",
    );
    const badTransforms: [IAutoMovieMeshTransform, string][] = [
      [{ rotation: { x: 1, y: 0, z: 0, w: 1 } }, "unit quaternion"],
      [{ scale: { x: 0, y: 1, z: 1 } }, "may not collapse an axis"],
    ];
    for (const [placement, message] of badTransforms)
      assert(
        throwsError(() => geometry.transformMesh(mesh, placement), message),
        "placement field refusal",
      );
    assert(
      throwsError(
        () =>
          geometry.transformMesh(
            {
              ...mesh,
              positions: [Number.MAX_VALUE, ...mesh.positions.slice(1)],
            },
            { scale: { x: 2, y: 1, z: 1 } },
          ),
        "positions must remain finite",
      ),
      "finite affine overflow refuses publication",
    );
  });

  test("retains the authored ranges of unnamed and empty mesh parts", (): void => {
    const geometry = AutoMovieEngineGeometry;
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const empty: IAutoMovieMesh = { ...mesh, positions: [], indices: [] };

    const assembly = geometry.mergeMeshParts([
      { id: "", mesh, transform: {} },
      { id: "empty", mesh: empty, transform: {} },
    ]);
    assert.deepStrictEqual(
      assembly.groups,
      [
      { id: "", start: 0, count: 3 },
      { id: "empty", start: 3, count: 0 },
    ],
      "exact string names and zero group",
    );
  });

  test("inspects closed topology and produces a finite signed volume across operand extremes", (): void => {
    const geometry = AutoMovieEngineGeometry;
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const empty: IAutoMovieMesh = { ...mesh, positions: [], indices: [] };

    function tetra(side: number): IAutoMovieMesh {
      return {
        ...mesh,
        positions: [0, 0, 0, side, 0, 0, 0, side, 0, 0, 0, side],
        indices: [0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3],
      };
    }
    const unit = geometry.inspectMeshTopology(tetra(1));
    assert.deepStrictEqual(
      [unit.volume, unit.boundaryEdges, unit.triangles],
      [1 / 6, 0, 4],
      "unit tetrahedral measure",
    );
    const side = 1e103;
    const expectedVolume = (side / 6) * side * side;
    const large = geometry.inspectMeshTopology(tetra(side));
    assert(
      large.watertight && Math.abs(large.volume / expectedVolume - 1) < 1e-15,
      "exact final volume survives an overflowing six-volume",
    );
    const opposite = tetra(side);
    opposite.indices = [...opposite.indices!].reverse();
    assert.deepStrictEqual(
      geometry.inspectMeshTopology(opposite).volume,
      -large.volume,
      "volume keeps its winding sign",
    );
    assert(
      throwsError(
        () => geometry.inspectMeshTopology(tetra(1e104)),
        "signed volume overflows",
      ),
      "truly unrepresentable volume refuses",
    );
    assert.deepStrictEqual(
      geometry.inspectMeshTopology({
        ...mesh,
        positions: [0, 0, 0, 1e200, 0, 0, 0, 1e200, 0],
      }).volume,
      0,
      "origin plane remains exact zero after intermediate overflow",
    );
    const emptyTopology = geometry.inspectMeshTopology({
      ...empty,
      positions: [Number.MAX_VALUE, 0, 0],
    });
    assert.deepStrictEqual(
      [
        emptyTopology.triangles,
        emptyTopology.boundaryEdges,
        emptyTopology.volume,
      ],
      [0, 0, 0],
      "unused finite vertex leaves empty incidence",
    );
    assert(
      throwsError(
        () =>
          geometry.inspectMeshTopology({
            ...mesh,
            positions: [Number.MAX_VALUE, ...mesh.positions.slice(1)],
          }),
        "unrepresentable weld cell",
      ),
      "finite coordinate with a nonfinite weld cell refuses",
    );
  });

  test("locates open and sliver defects and refuses unrepresentable weld controls", (): void => {
    const geometry = AutoMovieEngineGeometry;
    const mesh: IAutoMovieMesh = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      indices: [0, 1, 2],
      normals: null,
      uvs: null,
      skin: null,
    };
    const empty: IAutoMovieMesh = { ...mesh, positions: [], indices: [] };

    const defects: IAutoMovieMeshDefect[] = [
      { kind: "sliver", vertices: [0, 1, 2] },
      { kind: "open", vertices: [0, 1] },
      { kind: "open", vertices: [1, 2] },
      { kind: "open", vertices: [2, 0] },
    ];
    assert.deepStrictEqual(
      geometry.measureMeshDefects(
        {
          positions: new Float32Array(mesh.positions),
          indices: new Uint16Array([0, 1, 2]),
        },
        { sliver: 1.5 },
      ),
      defects,
      "typed buffers preserve aspect and defect order",
    );
    for (const [edge, weld] of [
      [1e160, 1e9],
      [1e-180, 1e200],
    ])
      assert.deepStrictEqual(
        geometry.measureMeshDefects(
          {
            positions: [0, 0, 0, edge!, 0, 0, 0, edge!, 0],
            indices: null,
          },
          { weld, sliver: 1.5 },
        ),
        defects,
        "right triangle keeps its dimensionless aspect",
      );
    assert.deepStrictEqual(
      geometry.measureMeshDefects(
        { positions: [0, 0, 0, 1, 0, 0, 2, 0, 0], indices: null },
        { sliver: 3 },
      ),
      defects,
      "collinear infinite aspect remains a legitimate defect",
    );
    assert.deepStrictEqual(
      geometry.measureMeshDefects(empty),
      [],
      "empty mesh has no located defects",
    );
    assert(
      throwsError(
        () => geometry.measureMeshDefects({ ...mesh, indices: [3, 1, 2] }),
        "at corner 0",
      ),
      "out-of-range vertex cannot create an incidence record",
    );
    assert(
      throwsError(
        () =>
          geometry.measureMeshDefects({
            ...mesh,
            positions: [Number.MAX_VALUE, ...mesh.positions.slice(1)],
          }),
        "has no lattice cell",
      ),
      "overflowing weld cell",
    );
    for (const invalid of [0, -1])
      for (const options of [{ weld: invalid }, { sliver: invalid }])
        assert(
          throwsError(
            () => geometry.measureMeshDefects(mesh, options),
            "is not a positive",
          ),
          "options require positive values",
        );
  });
});
