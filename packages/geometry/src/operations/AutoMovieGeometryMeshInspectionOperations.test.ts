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
