import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { IHumanAuricleConchaFloorParams } from "./IHumanAuricleConchaFloorParams";
import { sampleHumanAuricleRelief } from "./sampleHumanAuricleRelief";

/**
 * Synthesize the C2 tilted concave-paraboloid concha-floor axial relief
 * (`auricle.pole`) over `[poleStartStationMm, poleStationMm]`.
 *
 * Basis: `Derived` C2 quintic blend from outer concha wall into a 2nd-order
 * Taylor concave paraboloid
 * `z(r, phi) = poleStationMm + tau * r * (g_x cos phi + g_y sin phi) + 0.5 * k * r^2`,
 * where the first-harmonic tangent-plane gradient `(g_x, g_y)` is recovered
 * automatically by 1D Fourier projection of `z_wall(blendStartStationMm, phi)`
 * (`Source`: Zhu et al. 2017 conchal depth; `ESTIMATE`: curvature, coupling,
 * and transition window).
 *
 * Differential-geometric rationale:
 * - Over the concha floor, the realized axial position along the outward
 *   auricular normal is `z(s, phi) = s + h_height_clamped(s, phi) + h_pole(s, phi)`.
 * - Starting `auricle.pole` at or before the first station affected by clamping
 *   `auricle.height` lets `h_pole` cancel the terminal clamping drop smoothly
 *   before blending continuously (`z_target = (1 - w) * z_wall + w * z_bowl`,
 *   with zero discontinuous branch) into the strictly concave paraboloid bowl.
 * - Setting three zero control rows at both ends on the uniform cubic B-spline
 *   grid (Greville abscissae `u = r - 1`, `v = c - 1`) guarantees C2 continuity
 *   at entry and exact vanishing at the pole for engine `admitPole`.
 */
export function synthesizeHumanAuricleConchaPole(
  name: string,
  axis: AutoMovieVector3Tuple,
  originalHeightRelief: IAutoMovieLoftRelief,
  clampedHeightRelief: IAutoMovieLoftRelief,
  radiusAtStation: (station: number) => number,
  originalStationAt: (station: number) => number,
  poleStartStationMm: number,
  conchaFloor: IHumanAuricleConchaFloorParams,
): IAutoMovieLoftRelief {
  const rows: number = conchaFloor.poleReliefRows;
  const columns: number = conchaFloor.poleReliefColumns;
  const sStart: number = poleStartStationMm;
  const sBlend: number = conchaFloor.blendStartStationMm;
  const s1: number = conchaFloor.poleStationMm;
  const coreSpan: number = conchaFloor.coreStartStationMm - sBlend;
  const smoother: (t: number) => number =
    AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;
  const periodCount: number = columns - 3;
  const heights: number[] = new Array<number>(rows * columns).fill(0);
  const coupling: number = conchaFloor.tangentPlaneCoupling ?? 0;

  // Recover the incoming concha floor's 1st-harmonic tangent-plane gradient (gx, gy)
  // at `sBlend` via 1D Fourier projection so oblique floors close without a kink.
  let gx: number = 0;
  let gy: number = 0;
  if (coupling > 0) {
    const rRef: number = radiusAtStation(sBlend);
    if (rRef > 1e-6) {
      const sBlendOrig: number = originalStationAt(sBlend);
      let cosSum: number = 0;
      let sinSum: number = 0;
      for (let c: number = 0; c < periodCount; ++c) {
        const phi: number = (2 * Math.PI * (c - 1)) / periodCount;
        const zRef: number =
          sBlendOrig +
          sampleHumanAuricleRelief(originalHeightRelief, sBlendOrig, phi);
        cosSum += zRef * Math.cos(phi);
        sinSum += zRef * Math.sin(phi);
      }
      gx = (coupling * 2 * cosSum) / (periodCount * rRef);
      gy = (coupling * 2 * sinSum) / (periodCount * rRef);
    }
  }

  // Leave rows 0..2 and rows (rows-3)..(rows-1) strictly zero for C2 boundary clamping.
  // Uniform cubic B-spline Greville abscissae sit at `u = r - 1` and `v = c - 1`.
  for (let r: number = 3; r < rows - 3; ++r) {
    const u: number = Math.max(0, Math.min(rows - 3, r - 1));
    const s: number = sStart + (u / (rows - 3)) * (s1 - sStart);
    const radius: number = Math.max(0, radiusAtStation(s));
    const zBowlQuad: number =
      s1 + 0.5 * conchaFloor.bowlCurvaturePerMm * radius * radius;
    const w: number = smoother((s - sBlend) / coreSpan);
    const sOrig: number = originalStationAt(s);
    const entryFade: number = smoother((r - 2) / 3);

    for (let c: number = 0; c < periodCount; ++c) {
      const phi: number = (2 * Math.PI * (c - 1)) / periodCount;
      const hOrig: number = sampleHumanAuricleRelief(
        originalHeightRelief,
        sOrig,
        phi,
      );
      const hClamped: number = sampleHumanAuricleRelief(
        clampedHeightRelief,
        s,
        phi,
      );
      const zWall: number = sOrig + hOrig;
      const zBowl: number =
        zBowlQuad + radius * (gx * Math.cos(phi) + gy * Math.sin(phi));
      const zTarget: number = (1 - w) * zWall + w * zBowl;
      heights[r * columns + c] = (zTarget - (s + hClamped)) * entryFade;
    }
    // Periodic column wrap: last 3 columns repeat first 3 columns for C2 circumferential closure.
    for (let k: number = 0; k < 3; ++k) {
      heights[r * columns + periodCount + k] = heights[r * columns + k]!;
    }
  }

  return {
    name,
    stations: { start: sStart, end: s1 },
    phases: { start: 0, end: 2 * Math.PI },
    axis,
    rows,
    columns,
    heights,
  };
}
