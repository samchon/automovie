import { describe, expect, it } from "vitest";

import * as AutoMovieGeometryMeshInspectionOperations from "./AutoMovieGeometryMeshInspectionOperations";

describe("AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition", () => {
  it("accepts disjoint exhaustive partitions and reports overlaps, gaps, and out-of-range faces", () => {
    const ok = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
      4,
      [
        { chartId: "head", faceIndices: [0, 2] },
        { chartId: "body", faceIndices: [1, 3] },
      ],
    );
    expect(ok.valid).toBe(true);
    expect(ok.overlaps).toHaveLength(0);
    expect(ok.unassignedCount).toBe(0);

    const bad = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
      4,
      [
        { chartId: "head", faceIndices: [0, 1] },
        { chartId: "body", faceIndices: [1, 5] },
      ],
    );
    expect(bad.valid).toBe(false);
    expect(bad.overlaps).toEqual([
      { faceIndex: 1, existingChart: "head", collidingChart: "body" },
    ]);
    expect(bad.outOfRangeFaces).toEqual([{ chartId: "body", faceIndex: 5 }]);
    expect(bad.unassignedFaces).toEqual([2, 3]);
  });
});

it("distinguishes malformed signed surface features from an invalid point query", (): void => {
  const { SignedMeshFeatureError, createSignedMeshQuery } = AutoMovieGeometryMeshInspectionOperations;
  const sheet = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], normals: null, uvs: null, skin: null,
  };
  const open = { boundary: "open" } as const;
  expect(() => createSignedMeshQuery(sheet)).toThrow(SignedMeshFeatureError);
  expect(() => createSignedMeshQuery({ ...sheet, indices: [0, 1, 2, 0, 1, 2] }, open)).toThrow(SignedMeshFeatureError);
  const read = createSignedMeshQuery(sheet, open);
  expect(() => read([])).toThrow(/XYZ coordinates/);
  expect(() => read([])).not.toThrow(SignedMeshFeatureError);
  expect(read([1 / 4, 1 / 4, 1]).signedDistance).toBe(1);
});

describe("AutoMovieGeometryMeshInspectionOperations.readSegmentPiercing", () => {
  it("keeps the smaller share and every corner through reversal and a change of axes", () => {
    const read = AutoMovieGeometryMeshInspectionOperations.readSegmentPiercing;
    const small: number = Number.EPSILON / 16;
    for (const scale of [1, 1 / 32, 4096])
      for (const axis of [0, 1, 2]) {
        const at = (x: number, y: number, z: number): number[] => {
          const p: number[] = [x * scale, y * scale, z * scale];
          return [p[axis]!, p[(axis + 1) % 3]!, p[(axis + 2) % 3]!];
        };
        const face = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)];
        const a = at(1 / 8, 1 / 4, 1);
        const b = at(1 / 8, 1 / 4, -small);
        const point = at(1 / 8, 1 / 4, 0);
        expect(read(a, b, face)).toEqual({ point, shares: [small, 1, 5 / 8, 1 / 8, 1 / 4] });
        expect(read(b, a, face.slice().reverse())).toEqual({ point, shares: [1, small, 1 / 4, 1 / 8, 5 / 8] });
        expect(read(a, point, face)).toBeNull();
        expect(read(at(0, 1 / 4, 1), at(0, 1 / 4, -1), face)).toBeNull();
      }
  });
});
