import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import { AutoMovieGeometryMeshCrossingQuery as Crossing } from "../../geometry/intersection/AutoMovieGeometryMeshCrossingQuery";
import { AutoMovieGeometrySolidVector as Vector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import assert from "node:assert/strict";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { collarConstructionPortRings } from "./collarConstructionPortRings";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const curveConstructionPortCurve = AutoMovieGeometryConstructionPortOperations.curveConstructionPortCurve;

test("a bent groove keeps both ends of its collar free of folds", (): void => {
  const count: number = 64;
  const width: number = 24;
  const curve: ReturnType<typeof curveConstructionPortCurve> = curveConstructionPortCurve({
    centre: { station: 0, phase: 0 },
    semi: { stationMetres: 0.00002, phaseRadians: 0.3 },
    sense: 1,
  }, count, undefined);
  assert.ok(curve.success);
  for (const slope of [-0.5, 0.35, 0.5]) {
    const scale: number = width / 0.3;
    const channel: IAutoMovieSolidSurface = {
      name: "groove", orientation: 1,
      jet(u: number, v: number) {
        const z: number = scale * v;
        return {
          success: true as const,
          value: {
            p: [u * u / 2, u - slope * z * z / (2 * width), z] as AutoMovieVector3Tuple,
            u: [u, 1, 0] as AutoMovieVector3Tuple,
            v: [0, -scale * slope * z / width, scale] as AutoMovieVector3Tuple,
            uu: [1, 0, 0] as AutoMovieVector3Tuple,
            uv: [0, 0, 0] as AutoMovieVector3Tuple,
            vv: [0, -scale * scale * slope / width, 0] as AutoMovieVector3Tuple,
          },
        };
      },
    };
    const result: ReturnType<typeof collarConstructionPortRings> =
      collarConstructionPortRings(channel, curve.value, [0.125, 0.25, 0.5, 1, 2], [-1, 0, 0]);
    assert.ok(result.success);
    const points: AutoMovieVector3Tuple[] = [result.value.rims, ...result.value.points].flat();
    const indices: number[] = [];
    for (let a: number = 0; a < points.length - count; ++a) {
      const b: number = (a + 1) % count === 0 ? a + 1 - count : a + 1;
      const c: number = b + count;
      const d: number = a + count;
      if (Vector.distance(points[a]!, points[c]!) <= Vector.distance(points[b]!, points[d]!))
        indices.push(a, b, c, a, c, d);
      else indices.push(a, b, d, b, c, d);
    }
    const positions: number[] = points.flat().map((mm: number): number => mm / 1000);
    const measure: ReturnType<typeof Crossing.prepareSelf> = Crossing.prepareSelf({
      positions, indices, normals: null, uvs: null, skin: null,
    });
    assert.equal(measure(positions).crossings.length, 0, `groove slope ${slope}`);
  }
});
