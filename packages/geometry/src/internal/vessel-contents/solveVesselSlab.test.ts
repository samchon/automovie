import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselSweep } from "./IVesselSweep";
import { solveVesselSlab } from "./solveVesselSlab";
import { sweepVessel } from "./sweepVessel";

describe("solveVesselSlab Q24", (): void => {
  test("reads the slab cubic prepared by sweepVessel instead of rescanning every triangle", (): void => {
    const vertices = Float64Array.from([
      -1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1,
      -2, 1, -2, 2, 1, -2, 2, 1, 2, -2, 1, 2,
      -0.5, 2, -0.5, 0.5, 2, -0.5, 0.5, 2, 0.5, -0.5, 2, 0.5,
    ]);
    const corners = Int32Array.from([
      0, 1, 2, 0, 2, 3,
      0, 4, 5, 0, 5, 1,
      1, 5, 6, 1, 6, 2,
      2, 6, 7, 2, 7, 3,
      3, 7, 4, 3, 4, 0,
      4, 8, 9, 4, 9, 5,
      5, 9, 10, 5, 10, 6,
      6, 10, 11, 6, 11, 7,
      7, 11, 8, 7, 8, 4,
      8, 11, 10, 8, 10, 9,
    ]);
    const triCount: number = corners.length / 3;
    const areas = new Float64Array(3 * triCount);
    for (let t = 0; t < triCount; ++t) {
      const a = 3 * corners[3 * t]!;
      const b = 3 * corners[3 * t + 1]!;
      const c = 3 * corners[3 * t + 2]!;
      const ux = vertices[b]! - vertices[a]!;
      const uy = vertices[b + 1]! - vertices[a + 1]!;
      const uz = vertices[b + 2]! - vertices[a + 2]!;
      const vx = vertices[c]! - vertices[a]!;
      const vy = vertices[c + 1]! - vertices[a + 1]!;
      const vz = vertices[c + 2]! - vertices[a + 2]!;
      areas[3 * t] = 0.5 * (uy * vz - uz * vy);
      areas[3 * t + 1] = 0.5 * (uz * vx - ux * vz);
      areas[3 * t + 2] = 0.5 * (ux * vy - uy * vx);
    }
    const faces: IVesselFaces = { vertices, corners, areas, volume: 1 };
    const vertCount: number = vertices.length / 3;
    const sweep: IVesselSweep = {
      heights: new Float64Array(vertCount),
      levels: new Float64Array(vertCount),
      ranks: new Int32Array(vertCount),
      shown: new Float64Array(triCount),
      reached: new Float64Array(vertCount),
      changes: new Float64Array(4 * vertCount),
      cubics: new Float64Array(4 * vertCount),
      low: 0,
      invSpan: 0,
    };
    const normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    for (let v = 0; v < vertCount; ++v) sweep.heights[v] = vertices[3 * v + 1]!;
    const count: number = sweepVessel(faces, normal, sweep, 0, 2);
    assert.equal(count, 3);

    let shownReads: number = 0;
    const trackedSweep: IVesselSweep = {
      ...sweep,
      shown: new Proxy(sweep.shown, {
        get: (target, key) => {
          if (typeof key === "string" && key !== "length") ++shownReads;
          return Reflect.get(target, key, target) as unknown;
        },
      }),
    };
    const slab0 = solveVesselSlab(faces, trackedSweep, 0);
    const slab1 = solveVesselSlab(faces, trackedSweep, 1);
    // Exact frustum volumes: slab 0 (bottom 2x2 to mid 4x4, h=1) = (4 + 16 + 8)/3 = 28/3;
    // slab 1 (mid 4x4 to top 1x1, h=1) = (16 + 1 + 4)/3 = 7, total = 49/3.
    const v0End: number = slab0.c0 + slab0.dz * (slab0.c1 + slab0.dz * (slab0.c2 + slab0.dz * slab0.c3));
    const v1End: number = slab1.c0 + slab1.dz * (slab1.c1 + slab1.dz * (slab1.c2 + slab1.dz * slab1.c3));
    assert.ok(Math.abs(v0End - 28 / 3) < 1e-11, `slab0 end volume ${v0End}`);
    assert.ok(Math.abs(v1End - 49 / 3) < 1e-11, `slab1 end volume ${v1End}`);
    assert.equal(shownReads, 0, `expected 0 triangle scans in solveVesselSlab, got ${shownReads}`);
  });
});
