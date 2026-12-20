import { AutoMovieGeometryLoftRelief } from "@automovie/geometry";
import { nclose } from "@automovie/config";

import type { IAutoMovieLoftRelief } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { mirrorHumanBreastRelief } from "../../trunk-connections/breast-projection/mirrorHumanBreastRelief";
import { humanTrunkReliefNetMirror } from "./humanTrunkReliefNetMirror";

// An asymmetric field crossing phase zero. The mixed derivatives and both
// components of the moving frame are nonzero inside the window.
function relief(): IAutoMovieLoftRelief {
  const heights: number[] = new Array(90).fill(0);
  const shift: number[] = new Array(90).fill(0);
  heights[34] = 1;
  heights[45] = 3;
  shift[43] = 2;
  shift[54] = -1;
  return {
    name: "left", stations: { start: 20, end: 80 },
    phases: { start: -0.5, end: 0.9 },
    axis: [0.8, 0, 0.6], turn: [0, 1, 0],
    rows: 9, columns: 10, heights, shift,
    bearing: {
      turn: heights.map((h: number): number => h * 0.2),
      tilt: shift.map((d: number): number => d * 0.1),
    },
  };
}

for (const mirror of [humanTrunkReliefNetMirror, mirrorHumanBreastRelief])
  test(`${mirror.name} reflects a moving relief through second order`, (): void => {
    const left: IAutoMovieLoftRelief = relief();
    const right: IAutoMovieLoftRelief = mirror(left, "right");
    for (const s of [20, 47, 54, 80])
      for (const t of [-0.08, 0.21, 0.47]) {
        const a: number[] = AutoMovieGeometryLoftRelief.jet(left, s, t);
        const b: number[] = AutoMovieGeometryLoftRelief.jet(right, s, -t);
        // Reflection negates the lateral coordinate and each odd phase derivative.
        for (const [i, value] of a.entries())
          assert.ok(nclose(b[i]!, i === 2 || i === 4 ? -value : value, 1e-10));
        if (s === 20 || s === 80) {
          assert.ok(b.every((v: number): boolean => nclose(v, 0, 1e-12)));
          continue;
        }
        const p: ReturnType<typeof AutoMovieGeometryLoftRelief.bearing> =
          AutoMovieGeometryLoftRelief.bearing(left, s, t);
        const q: ReturnType<typeof AutoMovieGeometryLoftRelief.bearing> =
          AutoMovieGeometryLoftRelief.bearing(right, s, -t);
        assert.ok(p.success && q.success);
        for (const key of [
          "direction", "station", "phase", "stationSecond", "stationPhase", "phaseSecond",
        ] as const) {
          const sign: number = key === "phase" || key === "stationPhase" ? -1 : 1;
          for (const [i, value] of p.value[key].entries())
            assert.ok(nclose(q.value[key][i]!, sign * (i === 2 ? -value : value), 1e-10));
        }
      }
  });
