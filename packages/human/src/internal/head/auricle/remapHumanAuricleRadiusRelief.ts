import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type { IAutoMovieLoftRelief } from "@automovie/interface";

import type { IHumanAuricleConchaFloorParams } from "./IHumanAuricleConchaFloorParams";
import { sampleHumanAuricleRelief } from "./sampleHumanAuricleRelief";

/**
 * Reparameterize the terminal rows of the auricular radial relief (`auricle.radius`)
 * onto the remapped concha-floor stations and fade them C2 to zero before the
 * axisymmetric concha core so radial displacement never exceeds the shrinking
 * base conic hull radius or folds inner concha rings.
 *
 * Basis: `Derived` uniform cubic B-spline Greville resampling (`u = r - 1`,
 * `v = c - 1`) paired with quintic smoothstep attenuation and exact terminal
 * pole support clamping for engine `admitPole`.
 */
export function remapHumanAuricleRadiusRelief(
  relief: IAutoMovieLoftRelief,
  originalStationAt: (station: number) => number,
  conchaFloor: IHumanAuricleConchaFloorParams,
): IAutoMovieLoftRelief {
  const s0: number = relief.stations.start;
  const s1: number = relief.stations.end;
  const poleStationMm: number = conchaFloor.poleStationMm;
  if (poleStationMm >= s1 || poleStationMm <= s0) return relief;
  const rows: number = relief.rows;
  const cols: number = relief.columns;
  const periodCount: number = cols - 3;
  const phaseSpan: number = relief.phases.end - relief.phases.start;
  const blendStart: number = conchaFloor.blendStartStationMm;
  const coreSpan: number = conchaFloor.coreStartStationMm - blendStart;
  const smoother: (t: number) => number =
    AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;

  // First control row whose local B-spline support reaches `poleStationMm` must be zero.
  const uPole: number = ((poleStationMm - s0) / (s1 - s0)) * (rows - 3);
  const firstZeroRow: number = Math.min(
    rows - 4,
    Math.max(0, Math.floor(uPole)),
  );
  // First control row strictly beyond `blendStart` in Greville station `u = r - 1`.
  const uBlend: number = ((blendStart - s0) / (s1 - s0)) * (rows - 3);
  const firstRemapRow: number = Math.min(
    firstZeroRow,
    Math.max(0, Math.ceil(uBlend) + 2),
  );

  const heights: number[] = Array.from(relief.heights);
  for (let r: number = firstRemapRow; r < rows; ++r) {
    const base: number = r * cols;
    if (r >= firstZeroRow) {
      for (let c: number = 0; c < cols; ++c) heights[base + c] = 0;
      continue;
    }
    const u: number = Math.max(0, Math.min(rows - 3, r - 1));
    const s: number = s0 + (u / (rows - 3)) * (s1 - s0);
    const sOrig: number = originalStationAt(s);
    const fade: number = 1 - smoother((s - blendStart) / coreSpan);
    for (let c: number = 0; c < periodCount; ++c) {
      const phi: number =
        relief.phases.start + ((c - 1) / periodCount) * phaseSpan;
      heights[base + c] =
        sampleHumanAuricleRelief(relief, sOrig, phi) * fade;
    }
    for (let k: number = 0; k < 3; ++k) {
      heights[base + periodCount + k] = heights[base + k]!;
    }
  }
  return { ...relief, heights };
}
