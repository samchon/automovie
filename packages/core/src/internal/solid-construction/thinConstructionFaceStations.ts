import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { PROBES as LOFT_STATION_PROBES } from "../loft/engineLoftStations/PROBES";
import { solidSurfacePoint } from "../solid-trace/solidSurfacePoint";
import { CONSTRUCTION_VIEWS_SCALE } from "./CONSTRUCTION_VIEWS_SCALE";

/** Number of evenly strided ring phases probed for axial chord error. */
const RING_PROBES: number = 16;

/** Active millimetre thinning bounds over one candidate station span. */
interface IActiveSpanLimits {
  readonly chordMm: number;
  readonly minStepMm: number;
  readonly maxStepMm: number;
}

/**
 * Thin (and, where `maxStationStep` requires, subdivide) a lofted face's draw
 * stations according to its `IFaceGrid` budget while always preserving the
 * exact endpoints `stations[0]` and `stations[stations.length - 1]`.
 *
 * Uses `surface.point(u, v)` when available (falling back to `surface.jet`)
 * over a compact strided ring probe set so thinning runs in milliseconds even
 * on densely-knotted analytic lofts. Every omitted interior station deviates
 * from the linear interpolation between its bracketing kept stations by at
 * most the active `stationChord` (except where explicitly floored by
 * `minStationStep`). Any span overlapping a localized `window` takes the
 * strictest limits of the base budget and every overlapping window so coarse
 * regions never bridge across fine feature bands.
 */
export function thinConstructionFaceStations(
  surface: IAutoMovieSolidSurface,
  stations: readonly number[],
  phases: readonly number[],
  spec: IAutoMovieConstructionRealization.IFaceGrid,
  cachedRings?: ReadonlyMap<number, readonly AutoMovieVector3Tuple[]>,
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  const n: number = stations.length;
  if (n < 2) return { success: true, value: [...stations] };

  const hasThinning: boolean =
    spec.stationChord !== undefined ||
    spec.minStationStep !== undefined ||
    spec.maxStationStep !== undefined ||
    (spec.windows !== undefined && spec.windows.length > 0);
  if (!hasThinning) return { success: true, value: [...stations] };

  const baseChordMm: number =
    spec.stationChord === undefined
      ? 0
      : spec.stationChord * CONSTRUCTION_VIEWS_SCALE;
  const baseMinMm: number =
    spec.minStationStep === undefined
      ? 0
      : spec.minStationStep * CONSTRUCTION_VIEWS_SCALE;
  const baseMaxMm: number =
    spec.maxStationStep === undefined
      ? Infinity
      : spec.maxStationStep * CONSTRUCTION_VIEWS_SCALE;

  const windows: readonly {
    readonly startMm: number;
    readonly endMm: number;
    readonly chordMm: number;
    readonly minStepMm: number;
    readonly maxStepMm: number;
  }[] = (spec.windows ?? []).map(
    (
      w: IAutoMovieConstructionRealization.IFaceGridWindow,
    ): {
      readonly startMm: number;
      readonly endMm: number;
      readonly chordMm: number;
      readonly minStepMm: number;
      readonly maxStepMm: number;
    } => ({
      startMm: w.start * CONSTRUCTION_VIEWS_SCALE,
      endMm: w.end * CONSTRUCTION_VIEWS_SCALE,
      chordMm: w.stationChord * CONSTRUCTION_VIEWS_SCALE,
      minStepMm:
        w.minStationStep === undefined
          ? 0
          : w.minStationStep * CONSTRUCTION_VIEWS_SCALE,
      maxStepMm:
        w.maxStationStep === undefined
          ? Infinity
          : w.maxStationStep * CONSTRUCTION_VIEWS_SCALE,
    }),
  );

  function limitsFor(aMm: number, bMm: number): IActiveSpanLimits {
    let chordMm: number = baseChordMm;
    let minStepMm: number = baseMinMm;
    let maxStepMm: number = baseMaxMm;
    let matchedWindow: boolean = false;
    for (const w of windows) {
      if (w.endMm <= aMm || w.startMm >= bMm) continue;
      if (!matchedWindow) {
        matchedWindow = true;
        chordMm =
          spec.stationChord === undefined
            ? w.chordMm
            : Math.min(chordMm, w.chordMm);
        minStepMm = Math.min(minStepMm, w.minStepMm);
        maxStepMm = Math.min(maxStepMm, w.maxStepMm);
      } else {
        chordMm = Math.min(chordMm, w.chordMm);
        minStepMm = Math.min(minStepMm, w.minStepMm);
        maxStepMm = Math.min(maxStepMm, w.maxStepMm);
      }
    }
    return { chordMm, minStepMm, maxStepMm };
  }

  // Probe ring points in one flat buffer: station i, probe p -> 3 * (i * P + p).
  const probePhases: number[] = selectProbes(phases);
  const probeCount: number = probePhases.length;
  const needChordCheck: boolean =
    baseChordMm > 0 || windows.some((w): boolean => w.chordMm > 0);
  const ringBuffer: Float64Array | null = needChordCheck
    ? new Float64Array(n * probeCount * 3)
    : null;
  let warnings: IAutoMovieGeometryError[] | undefined;
  if (ringBuffer !== null) {
    let probeToCachedIndex: Int32Array | null = null;
    if (cachedRings !== undefined && cachedRings.size > 0) {
      probeToCachedIndex = new Int32Array(probeCount);
      for (let p: number = 0; p < probeCount; ++p) {
        const v: number = probePhases[p]!;
        const k: number = Math.round((v * LOFT_STATION_PROBES) / (2 * Math.PI));
        probeToCachedIndex[p] =
          k >= 0 &&
          k < LOFT_STATION_PROBES &&
          Object.is(v, (2 * Math.PI * k) / LOFT_STATION_PROBES)
            ? k
            : -1;
      }
    }
    for (let i: number = 0; i < n; ++i) {
      const u: number = stations[i]!;
      const rowOffset: number = i * probeCount * 3;
      const cachedRing: readonly AutoMovieVector3Tuple[] | undefined =
        probeToCachedIndex === null ? undefined : cachedRings?.get(u);
      for (let p: number = 0; p < probeCount; ++p) {
        const cachedIndex: number =
          cachedRing !== undefined && probeToCachedIndex !== null
            ? probeToCachedIndex[p]!
            : -1;
        let point: AutoMovieVector3Tuple;
        if (cachedIndex >= 0 && cachedIndex < cachedRing!.length) {
          point = cachedRing![cachedIndex]!;
        } else {
          const v: number = probePhases[p]!;
          const read: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(surface, u, v);
          if (read.warnings !== undefined)
            for (const warning of read.warnings) (warnings ??= []).push(warning);
          if (!read.success)
            return warnings === undefined ? read : { ...read, warnings };
          point = read.value;
        }
        const at: number = rowOffset + 3 * p;
        ringBuffer[at] = point[0];
        ringBuffer[at + 1] = point[1];
        ringBuffer[at + 2] = point[2];
      }
    }
  }

  function withinChord(
    anchor: number,
    candidate: number,
    chordMm: number,
  ): boolean {
    if (candidate <= anchor + 1) return true;
    if (ringBuffer === null || chordMm <= 0) return false;
    const span: number = stations[candidate]! - stations[anchor]!;
    const aRow: number = anchor * probeCount * 3;
    const bRow: number = candidate * probeCount * 3;
    const limitSq: number = chordMm * chordMm;
    for (let m: number = anchor + 1; m < candidate; ++m) {
      const t: number = (stations[m]! - stations[anchor]!) / span;
      const s: number = 1 - t;
      const mRow: number = m * probeCount * 3;
      for (let p: number = 0; p < probeCount; ++p) {
        const off: number = 3 * p;
        const dx: number =
          ringBuffer[mRow + off]! -
          (s * ringBuffer[aRow + off]! + t * ringBuffer[bRow + off]!);
        const dy: number =
          ringBuffer[mRow + off + 1]! -
          (s * ringBuffer[aRow + off + 1]! + t * ringBuffer[bRow + off + 1]!);
        const dz: number =
          ringBuffer[mRow + off + 2]! -
          (s * ringBuffer[aRow + off + 2]! + t * ringBuffer[bRow + off + 2]!);
        if (dx * dx + dy * dy + dz * dz > limitSq) return false;
      }
    }
    return true;
  }

  // Greedy forward selection preserving exact endpoints stations[0] and stations[n - 1].
  const out: number[] = [stations[0]!];
  let anchor: number = 0;
  while (anchor < n - 1) {
    let best: number = anchor + 1;
    for (let cand: number = anchor + 1; cand < n; ++cand) {
      const span: number = stations[cand]! - stations[anchor]!;
      const limits: IActiveSpanLimits = limitsFor(
        stations[anchor]!,
        stations[cand]!,
      );
      if (cand > anchor + 1 && span > limits.maxStepMm) break;
      const belowFloor: boolean =
        limits.minStepMm > 0 && span < limits.minStepMm;
      if (
        cand === anchor + 1 ||
        belowFloor ||
        withinChord(anchor, cand, limits.chordMm)
      ) {
        best = cand;
      } else {
        break;
      }
    }
    const startMm: number = stations[anchor]!;
    const endMm: number = stations[best]!;
    const finalLimits: IActiveSpanLimits = limitsFor(startMm, endMm);
    if (
      finalLimits.maxStepMm < Infinity &&
      endMm - startMm > finalLimits.maxStepMm
    ) {
      const cuts: number = Math.ceil(
        (endMm - startMm) / finalLimits.maxStepMm - 1e-9,
      );
      for (let k: number = 1; k < cuts; ++k)
        out.push(startMm + ((endMm - startMm) * k) / cuts);
    }
    out.push(endMm);
    anchor = best;
  }

  return warnings === undefined
    ? { success: true, value: out }
    : { success: true, value: out, warnings };
}

/** Pick up to `RING_PROBES` evenly strided phases from the face's phase array. */
function selectProbes(phases: readonly number[]): number[] {
  if (phases.length <= RING_PROBES) return [...phases];
  const out: number[] = new Array<number>(RING_PROBES);
  for (let p: number = 0; p < RING_PROBES; ++p)
    out[p] = phases[Math.floor((p * phases.length) / RING_PROBES)]!;
  return out;
}
