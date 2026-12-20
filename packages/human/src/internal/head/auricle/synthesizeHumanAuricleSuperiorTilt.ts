import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieSolidSurface,
  IAutoMovieViewLoft,
} from "@automovie/interface";

import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import type { IHumanAuricleSuperiorTiltParams } from "./IHumanAuricleSuperiorTiltParams";

/**
 * Synthesize the C2 superior auriculocephalic medial-tuck relief (`auricle.tilt`)
 * over `[rootStationMm, blendStartStationMm]` directly from the base auricle
 * loft's coronal vertical tilt angle `t3` (Fantini et al., SMC 2024,
 * `pinna-anthropometry-extraction`, MIT License).
 *
 * Differential-geometric guarantees:
 * - Three zero control rows at both station ends (`r < 3` and `r >= rows - 3`)
 *   on the uniform cubic B-spline grid ensure C2 entry/exit and exact zero
 *   displacement on the head-to-ear port (`s <= rootStationMm`) and the concha
 *   floor (`s >= blendStartStationMm`, preserving engine `admitPole`).
 * - Displacing along `medialAxis` (`[0, 0, -1]` on the `+Z` ear, automatically
 *   reflected to `[0, 0, +1]` by `humanConicLoftMirror`) preserves the side-view
 *   `(x, y)` silhouette identically while tucking only excessive superior
 *   lateral flare (`t3 > targetVerticalTiltRad`).
 * - Smooth C-inf hyperbolic capping against `maxProtrusionFraction *
 *   max(0, lateral - lateralRoot(phi))` prevents the projecting pinna from
 *   inverting across the temporal root surface.
 */
export function synthesizeHumanAuricleSuperiorTilt(
  name: string,
  baseFamily: IAutoMovieHumanConicLoft.IFamily,
  poleStationMm: number,
  capLengthMm: number,
  blendStartStationMm: number,
  tilt: IHumanAuricleSuperiorTiltParams,
): IAutoMovieLoftRelief {
  const rows: number = tilt.rows;
  const cols: number = tilt.columns;
  const period: number = cols - 3;
  const sStart: number = tilt.rootStationMm;
  const sEnd: number = blendStartStationMm;
  const heights: number[] = new Array<number>(rows * cols).fill(0);

  const axisLen: number = Math.hypot(
    tilt.medialAxis[0],
    tilt.medialAxis[1],
    tilt.medialAxis[2],
  );
  const medial: AutoMovieVector3Tuple = [
    tilt.medialAxis[0] / axisLen,
    tilt.medialAxis[1] / axisLen,
    tilt.medialAxis[2] / axisLen,
  ];
  // Lateral outward unit vector is the opposite of the medial tuck direction.
  const lateralOf = (p: readonly [number, number, number]): number =>
    -(p[0] * medial[0] + p[1] * medial[1] + p[2] * medial[2]);

  const stationCount: number = 32;
  const maxStation: number = poleStationMm - capLengthMm;
  const stations: number[] = Array.from(
    { length: stationCount },
    (_: unknown, i: number): number => (i / (stationCount - 1)) * maxStation,
  );
  const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
    baseFamily,
    stations,
  );
  const surface: IAutoMovieSolidSurface | null = loft.surface;
  if (surface === null) {
    throw new Error(
      `auricle superior tilt requires a valid base loft surface: ${loft.diagnostics.map((d: { detail: string }): string => d.detail).join("; ")}`,
    );
  }
  function samplePoint(
    s: number,
    phi: number,
  ): readonly [number, number, number] {
    const sampled = surface!.jet(s, phi);
    if (!sampled.success)
      throw new Error(
        `auricle superior tilt failed to sample base loft at (${s}, ${phi}): ${sampled.errors.map((e) => e.reason).join("; ")}`,
      );
    return sampled.value.p;
  }

  // Sample root lateral depth at `rootStationMm` and vertical bounds over the
  // free pinna window `[entryStartStationMm, exitStartStationMm]`.
  const lateralRoot: Float64Array = new Float64Array(period);
  const scanSteps: number = 10;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  for (let c: number = 0; c < period; ++c) {
    const phi: number = -Math.PI + ((c - 1) / period) * 2 * Math.PI;
    lateralRoot[c] = lateralOf(samplePoint(sStart, phi));
    for (let k: number = 0; k <= scanSteps; ++k) {
      const s: number =
        tilt.entryStartStationMm +
        (k / scanSteps) * (tilt.exitStartStationMm - tilt.entryStartStationMm);
      const y: number = samplePoint(s, phi)[1];
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  const heightSpan: number = maxY - minY;
  const yTragus: number = minY + 0.45 * heightSpan;
  const superiorSpan: number = maxY - yTragus;
  const yBase: number = minY + 0.15 * heightSpan;
  const tuckSpan: number = maxY - yBase;
  if (!(superiorSpan > 1e-6) || !(tuckSpan > 1e-6)) {
    return buildRelief(name, sStart, sEnd, medial, rows, cols, heights);
  }

  // Measure tragus lateral depth (outermost anterior rim on the projecting free
  // pinna `[entryEndStationMm, exitStartStationMm]`, avoiding cheek root skin)
  // and superior apex lateral depth (outermost lateral point in top 2.5% band),
  // matching the lateral depth image `pinna_img` in Fantini et al. (SMC 2024)
  // `measure_anthropometry.m:measure_t3`.
  const tragusHalfBand: number = Math.max(1.5, 0.04 * heightSpan);
  const topBand: number = Math.max(1.0, 0.025 * heightSpan);
  let tragusX: number = -Infinity;
  let tragusLateral: number = -Infinity;
  let topLateral: number = -Infinity;
  for (let c: number = 0; c < period; ++c) {
    const phi: number = -Math.PI + ((c - 1) / period) * 2 * Math.PI;
    for (let k: number = 0; k <= scanSteps; ++k) {
      const s: number =
        tilt.entryEndStationMm +
        (k / scanSteps) * (tilt.exitStartStationMm - tilt.entryEndStationMm);
      const p: readonly [number, number, number] = samplePoint(s, phi);
      const lat: number = lateralOf(p);
      if (Math.abs(p[1] - yTragus) <= tragusHalfBand && p[0] > tragusX) {
        tragusX = p[0];
        tragusLateral = lat;
      }
      if (p[1] >= maxY - topBand && lat > topLateral) {
        topLateral = lat;
      }
    }
  }
  if (!Number.isFinite(topLateral) || !Number.isFinite(tragusLateral)) {
    return buildRelief(name, sStart, sEnd, medial, rows, cols, heights);
  }
  const excessTopLateral: number =
    topLateral -
      tragusLateral -
      superiorSpan * Math.tan(tilt.targetVerticalTiltRad);
  if (!(excessTopLateral > 0)) {
    return buildRelief(name, sStart, sEnd, medial, rows, cols, heights);
  }

  const smoother: (t: number) => number =
    AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;
  const entrySpan: number = tilt.entryEndStationMm - tilt.entryStartStationMm;
  const exitSpan: number = tilt.exitEndStationMm - tilt.exitStartStationMm;

  for (let r: number = 3; r < rows - 3; ++r) {
    const u: number = Math.max(0, Math.min(rows - 3, r - 1));
    const s: number = sStart + (u / (rows - 3)) * (sEnd - sStart);
    const fadeIn: number = smoother((s - tilt.entryStartStationMm) / entrySpan);
    const fadeOut: number =
      1 - smoother((s - tilt.exitStartStationMm) / exitSpan);
    const fadeS: number = fadeIn * fadeOut;
    if (fadeS <= 0) continue;

    for (let c: number = 0; c < period; ++c) {
      const phi: number = -Math.PI + ((c - 1) / period) * 2 * Math.PI;
      const p: readonly [number, number, number] = samplePoint(s, phi);
      const uy: number = Math.max(0, Math.min(1, (p[1] - yBase) / tuckSpan));
      const protrusion: number = lateralOf(p) - lateralRoot[c]!;
      if (!(uy > 0 && protrusion > 0)) continue;
      // Stationary-apex profile `sin((pi/2) * uy)` has zero slope at `uy = 1`,
      // preserving the rounded superior helix arch instead of pinching the tip.
      const raw: number = excessTopLateral * Math.sin((Math.PI / 2) * uy);
      const limit: number = tilt.maxProtrusionFraction * protrusion;
      heights[r * cols + c] = fadeS * limit * Math.tanh(raw / limit);
    }
    for (let k: number = 0; k < 3; ++k) {
      heights[r * cols + period + k] = heights[r * cols + k]!;
    }
  }

  return buildRelief(name, sStart, sEnd, medial, rows, cols, heights);
}

function buildRelief(
  name: string,
  sStart: number,
  sEnd: number,
  axis: AutoMovieVector3Tuple,
  rows: number,
  columns: number,
  heights: number[],
): IAutoMovieLoftRelief {
  return {
    name,
    stations: { start: sStart, end: sEnd },
    phases: { start: -Math.PI, end: Math.PI },
    axis,
    rows,
    columns,
    heights,
  };
}
