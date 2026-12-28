import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import { AutoMovieGeometryMeshSeparationOperations } from "../../index";
import type { IMeshGapSurface } from "./IMeshGapSurface";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import type { IPointMeshGapProbe } from "./IPointMeshGapProbe";
import { createPointMeshGapProbe } from "./createPointMeshGapProbe";
import { locateMeshGap } from "./locateMeshGap";
import { locatePointMeshGap } from "./locatePointMeshGap";
import { prepareMeshGapSurface } from "./prepareMeshGapSurface";

function mesh(positions: number[], indices: number[] | null = null): IAutoMovieMesh {
  return { positions, indices, normals: null, uvs: null, skin: null };
}

function oraclePointGap(
  point: readonly [number, number, number],
  surface: IMeshGapSurface,
): { distance: number; first: number[]; second: number[] } {
  const spot: IMeshGapSurface = prepareMeshGapSurface(
    mesh(
      [
        point[0],
        point[1],
        point[2],
        point[0],
        point[1],
        point[2],
        point[0],
        point[1],
        point[2],
      ],
      [0, 1, 2],
    ),
    "PointOracle",
  );
  return locateMeshGap(spot, surface);
}

function wrapReadCounter(
  node: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>,
  reads: { count: number },
): IAutoMovieMeshQueryHierarchy<IMeshGapTriangle> {
  if (node.type === "branch") {
    return {
      type: "branch",
      low: node.low,
      high: node.high,
      left: wrapReadCounter(node.left, reads),
      right: wrapReadCounter(node.right, reads),
    };
  }
  return {
    type: "leaf",
    low: node.low,
    high: node.high,
    triangles: node.triangles.map((tri: IMeshGapTriangle): IMeshGapTriangle => ({
      ordinal: tri.ordinal,
      get corners(): Float64Array {
        ++reads.count;
        return tri.corners;
      },
      low: tri.low,
      high: tri.high,
      centre: tri.centre,
    })),
  };
}

describe("locatePointMeshGap", () => {
  test("matches one-triangle prepareMeshGapSurface + locateMeshGap bit-for-bit on face, edge, vertex, coplanar, and rim cases", () => {
    const patch: IMeshGapSurface = prepareMeshGapSurface(
      mesh(
        [
          0, 0, 0,
          2, 0, 0,
          0, 2, 0,
          2, 2, 0.25,
        ],
        [0, 1, 2, 1, 3, 2],
      ),
      "Patch",
    );
    const rim: IMeshGapSurface = prepareMeshGapSurface(
      mesh(
        [
          0, 0, 0, 2, 0, 0, 0, 0, 0,
          2, 0, 0, 2, 2, 0.25, 2, 0, 0,
          2, 2, 0.25, 0, 2, 0, 2, 2, 0.25,
          0, 2, 0, 0, 0, 0, 0, 2, 0,
        ],
      ),
      "Rim",
    );
    const points: readonly (readonly [number, number, number])[] = [
      [0.4, 0.5, 0.75], // interior projection above first triangle
      [1.4, 1.3, -0.6], // interior projection below tilted second triangle
      [0.5, 0.5, 0], // coplanar interior (zero distance)
      [1, 0, 0], // coplanar on boundary edge (zero distance)
      [0, 0, 0], // coplanar on vertex (zero distance)
      [-0.5, 0.75, 0], // coplanar outside triangle (projects to edge)
      [-0.4, -0.3, 0], // coplanar outside corner (projects to vertex)
      [1, -0.8, 0.6], // edge closest witness off plane
      [2.5, 2.4, 0.9], // vertex closest witness off plane
      [1, 1, 0.5], // shared interior diagonal
    ];

    const probe: IPointMeshGapProbe =
      AutoMovieGeometryMeshSeparationOperations.createPointMeshGapProbe();
    const saved: Array<{ distance: number; first: number[]; second: number[] }> = [];
    for (const point of points) {
      const onPatch =
        AutoMovieGeometryMeshSeparationOperations.locatePointMeshGap(
          point,
          patch,
          probe,
        );
      const onRim =
        AutoMovieGeometryMeshSeparationOperations.locatePointMeshGap(
          point,
          rim,
          probe,
        );
      assert.deepEqual(onPatch, oraclePointGap(point, patch));
      assert.deepEqual(onRim, oraclePointGap(point, rim));
      assert.deepEqual(
        AutoMovieGeometryMeshSeparationOperations.locatePointMeshGap(
          point,
          patch,
        ),
        onPatch,
      );
      saved.push(onPatch, onRim);
    }

    // Reusing one probe across all queries must not alias or mutate earlier results.
    for (let i: number = 0; i < points.length; ++i) {
      const point: readonly [number, number, number] = points[i]!;
      assert.deepEqual(saved[2 * i], oraclePointGap(point, patch));
      assert.deepEqual(saved[2 * i + 1], oraclePointGap(point, rim));
    }
  });

  test("preserves exact visitMeshGap and locateMeshGap tie order on same-leaf and cross-branch equidistant triangles", () => {
    // Same-leaf tie: two symmetric triangles at x = -1 and x = +1, equidistant from x = 0.
    const sameLeaf: IMeshGapSurface = prepareMeshGapSurface(
      mesh([
        -1, 0, 0, -1, 1, 0, -1, 0, 1,
        1, 0, 0, 1, 1, 0, 1, 0, 1,
      ]),
      "SameLeafTie",
    );
    const sameLeafReversed: IMeshGapSurface = prepareMeshGapSurface(
      mesh([
        1, 0, 0, 1, 1, 0, 1, 0, 1,
        -1, 0, 0, -1, 1, 0, -1, 0, 1,
      ]),
      "SameLeafTieReversed",
    );
    const probe: IPointMeshGapProbe = createPointMeshGapProbe();
    const center: readonly [number, number, number] = [0, 0.25, 0.25];
    assert.deepEqual(
      locatePointMeshGap(center, sameLeaf, probe),
      oraclePointGap(center, sameLeaf),
    );
    assert.deepEqual(
      locatePointMeshGap(center, sameLeafReversed, probe),
      oraclePointGap(center, sameLeafReversed),
    );
    assert.equal(locatePointMeshGap(center, sameLeaf, probe).second[0], -1);
    assert.equal(locatePointMeshGap(center, sameLeafReversed, probe).second[0], 1);

    // Cross-branch tie: 24 triangles split across left (x <= -1) and right (x >= +1) subtrees.
    const positions: number[] = [];
    for (let k: number = 0; k < 12; ++k) {
      const xLeft: number = -1 - k;
      positions.push(xLeft, 0, 0, xLeft, 1, 0, xLeft, 0, 1);
      const xRight: number = 1 + k;
      positions.push(xRight, 0, 0, xRight, 1, 0, xRight, 0, 1);
    }
    const multiBranch: IMeshGapSurface = prepareMeshGapSurface(
      mesh(positions),
      "CrossBranchTie",
    );
    assert.equal(multiBranch.root.type, "branch");

    const tiePoints: readonly (readonly [number, number, number])[] = [
      [0, 0.3, 0.2],
      [0, 0, 0],
      [0, 1.5, 0.5],
      [0, -0.5, -0.5],
    ];
    for (const point of tiePoints) {
      assert.deepEqual(
        locatePointMeshGap(point, multiBranch, probe),
        oraclePointGap(point, multiBranch),
      );
    }
  });

  test("reuses one probe across N points and two surfaces with identical BVH pruning and zero per-point BVH builds", () => {
    const surfacePositions: number[] = [];
    const rimPositions: number[] = [];
    for (let i: number = 0; i < 36; ++i) {
      const x: number = i * 0.2;
      const y: number = ((i * 7) % 11) * 0.15;
      const z: number = ((i * 5) % 9) * 0.1;
      surfacePositions.push(x, y, z, x + 0.18, y, z + 0.04, x, y + 0.16, z - 0.03);
      rimPositions.push(x, y, z, x + 0.18, y, z + 0.04, x, y, z);
    }
    const mainSurface: IMeshGapSurface = prepareMeshGapSurface(
      mesh(surfacePositions),
      "MainSurface",
    );
    const rimSurface: IMeshGapSurface = prepareMeshGapSurface(
      mesh(rimPositions),
      "RimSurface",
    );
    assert.equal(mainSurface.root.type, "branch");
    assert.equal(rimSurface.root.type, "branch");

    const probe: IPointMeshGapProbe = createPointMeshGapProbe();
    const initialRoot = probe.root;
    const initialTriangles = probe.root.triangles;
    const initialTriangle = probe.root.triangles[0];
    const initialCorners = probe.corners;
    const initialCoords = probe.coords;
    const initialBest = probe.best;
    const initialScratch = probe.scratch;
    let totalProbeReads: number = 0;

    for (let p: number = 0; p < 64; ++p) {
      const point: [number, number, number] = [
        (p * 0.113) % 7.2,
        ((p * 0.271) % 1.8) - 0.1,
        ((p * 0.193) % 1.2) - 0.2,
      ];
      const typedPoint: Float64Array = new Float64Array(point);

      const probeReads = { count: 0 };
      const oracleReads = { count: 0 };
      const countedMainForProbe: IMeshGapSurface = {
        root: wrapReadCounter(mainSurface.root, probeReads),
      };
      const countedMainForOracle: IMeshGapSurface = {
        root: wrapReadCounter(mainSurface.root, oracleReads),
      };

      const fastMain = locatePointMeshGap(typedPoint, countedMainForProbe, probe);
      const fastRim = locatePointMeshGap(typedPoint, rimSurface, probe);

      const refMain = oraclePointGap(point, countedMainForOracle);
      const refRim = oraclePointGap(point, rimSurface);

      assert.deepEqual(fastMain, refMain);
      assert.deepEqual(fastRim, refRim);
      assert.equal(probeReads.count, oracleReads.count);
      totalProbeReads += probeReads.count;
      assert.equal(probe.root, initialRoot);
      assert.equal(probe.root.triangles, initialTriangles);
      assert.equal(probe.root.triangles[0], initialTriangle);
      assert.equal(probe.root.triangles.length, 1);
      assert.equal(probe.corners, initialCorners);
      assert.equal(probe.coords, initialCoords);
      assert.equal(probe.best, initialBest);
      assert.equal(probe.scratch, initialScratch);
    }
    // Every triangle check reads corners once in visitMeshGap (and materializes
    // witness coordinates directly without rereading corners), so total reads stay
    // well below an unpruned scan of all 36 triangles across 64 points.
    assert.ok(totalProbeReads < 64 * 36);
  });

  test("locates a point whose squared distance to a surface overflows binary64", () => {
    const low: IMeshGapSurface = prepareMeshGapSurface(
      mesh([0, 0, 0, 1, 0, 0, 0, 1, 0]),
      "Low",
    );
    const probe: IPointMeshGapProbe = createPointMeshGapProbe();
    const control = locatePointMeshGap([0, 0, 1], low, probe);
    assert.deepEqual(control, { distance: 1, first: [0, 0, 1], second: [0, 0, 0] });

    const far = locatePointMeshGap([0, 0, 1e200], low, probe);
    assert.deepEqual(far, { distance: 1e200, first: [0, 0, 1e200], second: [0, 0, 0] });

    const freshFar = locatePointMeshGap([0, 0, 1e200], low);
    assert.deepEqual(freshFar, far);
  });
});
