import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMesh } from "@automovie/interface";

import { measureMeshGap } from "./measureMeshGap";
import { prepareMeshGapSurface } from "./prepareMeshGapSurface";

/** A row of `count` right triangles with legs of 1 m in the plane z, 3 m apart along x. */
function row(count: number, z: number): IAutoMovieMesh {
  const positions: number[] = [];
  for (let at: number = 0; at < count; ++at)
    positions.push(3 * at, 0, z, 3 * at + 1, 0, z, 3 * at, 1, z);
  return { positions, indices: null, normals: null, uvs: null, skin: null };
}

describe("measureMeshGap", () => {
  test("measures the least distance between deep hierarchies in either order", () => {
    const low = prepareMeshGapSurface(row(40, 0), "Low");
    const high = prepareMeshGapSurface(row(40, 2.5), "High");
    assert.ok(low.root.type === "branch");
    assert.equal(measureMeshGap(low, high), 2.5);
    assert.equal(measureMeshGap(high, low), 2.5);
  });

  test("reads touching surfaces as zero", () => {
    const low = prepareMeshGapSurface(row(1, 0), "Low");
    const touching = prepareMeshGapSurface(
      { positions: [1, 0, 0, 2, 0, 0, 1, 1, 1], indices: null, normals: null, uvs: null, skin: null },
      "Touching",
    );
    assert.equal(measureMeshGap(low, touching), 0);
  });

  test("measures the least gap between 20x20 opposing triangulated sheets", () => {
    function sheet(cols: number, rows: number, z: number, bulge: number): IAutoMovieMesh {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let r: number = 0; r <= rows; ++r) {
        for (let c: number = 0; c <= cols; ++c) {
          const dx: number = (c - cols / 2) / cols;
          const dy: number = (r - rows / 2) / rows;
          positions.push(c * 0.1, r * 0.1, z + bulge * (dx * dx + dy * dy));
        }
      }
      const stride: number = cols + 1;
      for (let r: number = 0; r < rows; ++r) {
        for (let c: number = 0; c < cols; ++c) {
          const i00: number = r * stride + c;
          const i10: number = i00 + 1;
          const i01: number = i00 + stride;
          const i11: number = i01 + 1;
          indices.push(i00, i10, i11, i00, i11, i01);
        }
      }
      return { positions, indices, normals: null, uvs: null, skin: null };
    }
    const lower = prepareMeshGapSurface(sheet(20, 20, 0, -0.5), "Lower");
    const upper = prepareMeshGapSurface(sheet(20, 20, 0.35, 0.5), "Upper");
    const gap: number = measureMeshGap(lower, upper);
    assert.ok(Math.abs(gap - 0.35) < 1e-12, `gap ${gap}`);
  });
});
