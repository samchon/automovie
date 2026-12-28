import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { modelForms } from "./modelForms";
import { truncateHull } from "./truncateHull";

/** Blocks laid in half bond, 0.4064 by 0.2032 by 0.2 m, whose places are sums and differences of these. */
function blocks(): readonly IAutoMoviePhysicalHullFaces.IHull[] {
  const [length, height, wide, high] = [2.4384, 2.5, 16 * 0.0254, 8 * 0.0254];
  const rectangle = (left: number, low: number, right: number, top: number) =>
    [{ x: left, y: low }, { x: right, y: low }, { x: right, y: top }, { x: left, y: top }];
  const result = modelForms({ physical: true, shape: {
    type: "pattern",
    element: { type: "extrusion", depth: 0.2, outer: rectangle(-length / 2, -height / 2, wide - length / 2, high - height / 2) },
    rule: { type: "lattice", step: { x: wide, y: 0, z: 0 }, row: { x: 0, y: high, z: 0 }, shifts: [0, -0.5],
      fill: { outline: rectangle(-length / 2, -height / 2, length / 2, height / 2) },
      loose: [rectangle(-0.45, 0.8 - height / 2, 0.45, 0.8 + 0.85 - height / 2)] },
  } });
  assert.ok(result.success, JSON.stringify(result));
  return result.value.map(({ cell }) => cell!.hull);
}

test("every block of a bond keeps a closed surface under its cut corners, wherever it stands", (): void => {
  const share: number = 0.06;
  const failed: string[] = [];
  for (const [k, hull] of blocks().entries()) {
    const sizes: number[] = (["x", "y", "z"] as const).map((axis) => {
      const values: number[] = hull.vertices.map((vertex: IAutoMovieVector3) => vertex[axis]);
      return Math.max(...values) - Math.min(...values);
    });
    const { watertight, degenerate, nonManifoldEdges, triangles, volume } = inspectMeshTopology(truncateHull(hull, share));
    // Each of the eight corners loses a sixth of the box of its three cuts.
    const wanted: number = sizes[0]! * sizes[1]! * sizes[2]! * (1 - 8 * share ** 3 / 6);
    if (!watertight || degenerate || nonManifoldEdges || Math.abs(volume / wanted - 1) > 1e-9)
      failed.push(`${k}: ${hull.vertices.length} corners ${hull.faces.length} faces, ${watertight} ${degenerate} ${nonManifoldEdges} ${triangles} ${volume / wanted} ${JSON.stringify(hull.vertices)}`);
  }
  assert.deepEqual(failed, []);
});

test("truncateHull finds unique axial extremes in a single pass over corners", (): void => {
  // Unit box: every face has 4 extreme corners so none are retained uncut; buildConvexHull sees only fresh cut points.
  const raw = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ] as const;
  let xReads: number = 0;
  const vertices: IAutoMovieVector3[] = raw.map(([px, py, pz]) => ({
    get x(): number {
      ++xReads;
      return px;
    },
    y: py,
    z: pz,
  }));
  const faceIndices = [
    [0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [0, 4, 7, 3], [1, 2, 6, 5],
  ] as const;
  const hull: IAutoMoviePhysicalHullFaces.IHull = {
    vertices,
    faces: faceIndices.map((idx) => ({
      loop: idx.map((k) => vertices[k]!),
      normal: { x: 0, y: 0, z: 0 },
      offset: 0,
    })),
    centre: { x: 0, y: 0, z: 0 },
    radius: Math.sqrt(3),
    depth: 1,
    buried: 0,
    tolerance: 1e-6,
  };
  const mesh = truncateHull(hull, 0.2);
  assert.ok(inspectMeshTopology(mesh).watertight);
  // Old 12-pass extreme scan read corner.x 4 times per corner (32 reads) + 48 edge-cut reads = 80;
  // single-pass extreme scan reads corner.x once per corner (8 reads) + 48 edge-cut reads = 56.
  assert.ok(xReads <= 60, `truncateHull read corner.x ${xReads} times`);
});
