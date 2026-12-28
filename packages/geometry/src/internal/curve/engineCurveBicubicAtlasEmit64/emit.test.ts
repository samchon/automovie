import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieBicubicAtlasTessellation64 } from "@automovie/interface";

import { ATLAS_SIDES } from "../engineCurve/ATLAS_SIDES";
import { bicubicAtlasPlan64 } from "../engineCurve/bicubicAtlasPlan64";
import { bicubicAtlasRegistry64 } from "../engineCurve/bicubicAtlasRegistry64";
import { emit } from "./emit";

describe("engineCurveBicubicAtlasEmit64.emit", () => {
  test("reads each patch grid once per patch instead of re-differentiating gridTangent per vertex (NM14)", () => {
    const ids: number[] = Array.from({ length: 16 }, (_: unknown, i: number) => i);
    // Curved paraboloid patch z = (u - 0.5)^2 + (v - 0.5)^2 scaled so it subdivides into multiple cells.
    const controlsMm: AutoMovieVector3Tuple[] = ids.map((id: number): AutoMovieVector3Tuple => {
      const c: number = id % 4;
      const r: number = Math.floor(id / 4);
      const u: number = c / 3;
      const v: number = r / 3;
      return [10 * u, 10 * v, 4 * (u - 0.5) * (u - 0.5) + 4 * (v - 0.5) * (v - 0.5)];
    });
    const input: IAutoMovieBicubicAtlasTessellation64.IInput = {
      topologyDomain: "emit-work-guard",
      controlsMm,
      patches: [{ id: "curved", controlIds: ids }],
      toleranceMm: 0.2,
      maxCells: 64,
      maxVerticesPerChunk: 256,
    };
    const prepared = bicubicAtlasPlan64(input, ATLAS_SIDES);
    const registered = bicubicAtlasRegistry64(input, prepared);
    let gridRowReads: number = 0;
    const rawGrid = prepared.plans[0]!.grid;
    prepared.plans[0]!.grid = new Proxy(rawGrid, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) gridRowReads += 1;
        return Reflect.get(target, prop, receiver);
      },
    });
    const stream = emit(input, prepared, registered);
    let totalTriangles: number = 0;
    let totalVertices: number = 0;
    let next = stream.next();
    while (!next.done) {
      totalTriangles += next.value.counts.triangles;
      totalVertices += next.value.counts.vertices;
      // Unit normals on non-degenerate surface points.
      for (let i: number = 0; i < next.value.normals.length; i += 3) {
        const len: number = Math.hypot(
          next.value.normals[i]!,
          next.value.normals[i + 1]!,
          next.value.normals[i + 2]!,
        );
        assert.ok(Math.abs(len - 1) <= 1e-12, `normal length ${len}`);
      }
      next = stream.next();
    }
    assert.ok(totalTriangles >= 32, `expected >= 32 triangles, got ${totalTriangles}`);
    assert.ok(totalVertices >= 25, `expected >= 25 vertices, got ${totalVertices}`);
    // Unrepaired jet() calls gridValue + gridTangent on every vertex (200+ row reads).
    assert.ok(
      gridRowReads <= 8,
      `expected <= 8 patch grid row reads (once per patch), got ${gridRowReads}`,
    );
  });
});
