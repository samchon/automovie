import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometryConstructionViews } from "../../geometry/construction/AutoMovieGeometryConstructionViews";
import type {
  IAutoMovieGeometryRealization,
} from "../../geometry/construction/IAutoMovieGeometryRealization";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { constructionProbeIndex } from "./constructionProbeIndex";

const solidSurfacePoint = AutoMovieGeometrySolidTraceOperations.solidSurfacePoint;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;

/**
 * Thin (and, where `maxStationStep` requires, subdivide) a lofted face's draw
 * stations according to its `IFaceGrid` budget while always preserving the
 * exact endpoints `stations[0]` and `stations[stations.length - 1]`.
 *
 * Uses `surface.point(u, v)` when available (falling back to `surface.jet`)
 * at each requested draw phase. Every omitted interior station deviates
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
  spec: IAutoMovieGeometryRealization.IFaceGrid,
  cachedRings?: ReadonlyMap<number, readonly AutoMovieVector3Tuple[]>,
  columns?: ReadonlyMap<number, Float64Array>,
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
      w: IAutoMovieGeometryRealization.IFaceGridWindow,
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

  // A localized ridge may lie between any two probes. Check the actual
  // output grid, and only read rows needed for a possible omission.
  const phaseCount: number = phases.length;
  const rows: (Float64Array | undefined)[] = [];
  const spare: Float64Array[] = [];
  let nextRow: number = 0;
  let warnings: IAutoMovieGeometryError[] | undefined;
  let cachedIndices: Int32Array | undefined;

  function sampleRows(
    anchor: number,
    candidate: number,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> | undefined {
    if (
      cachedIndices === undefined &&
      cachedRings !== undefined &&
      cachedRings.size > 0
    ) {
      cachedIndices = Int32Array.from(phases, constructionProbeIndex);
    }
    for (nextRow = Math.max(nextRow, anchor); nextRow <= candidate; ++nextRow) {
      const u: number = stations[nextRow]!;
      const row: Float64Array = spare.pop() ?? new Float64Array(phaseCount * 3);
      rows[nextRow] = row;
      const cachedRing: readonly AutoMovieVector3Tuple[] | undefined =
        cachedIndices === undefined ? undefined : cachedRings?.get(u);
      for (let p: number = 0; p < phaseCount; ++p) {
        const column = columns?.get(phases[p]!);
        if (column !== undefined) {
          const from = nextRow * 3;
          row[p * 3] = column[from]!;
          row[p * 3 + 1] = column[from + 1]!;
          row[p * 3 + 2] = column[from + 2]!;
          continue;
        }
        const cachedIndex: number =
          cachedRing !== undefined && cachedIndices !== undefined
            ? cachedIndices[p]!
            : -1;
        let point: AutoMovieVector3Tuple;
        if (cachedIndex >= 0 && cachedIndex < cachedRing!.length) {
          point = cachedRing![cachedIndex]!;
        } else {
          const v: number = phases[p]!;
          const read: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(
            surface,
            u,
            v,
          );
          if (read.warnings !== undefined)
            for (const warning of read.warnings)
              (warnings ??= []).push(warning);
          if (!read.success)
            return warnings === undefined ? read : { ...read, warnings };
          point = read.value;
        }
        const at: number = 3 * p;
        row[at] = point[0];
        row[at + 1] = point[1];
        row[at + 2] = point[2];
      }
    }
    return undefined;
  }

  function withinChord(
    anchor: number,
    candidate: number,
    chordMm: number,
  ): boolean {
    const span: number = stations[candidate]! - stations[anchor]!;
    const aRow: Float64Array = rows[anchor]!;
    const bRow: Float64Array = rows[candidate]!;
    const limitSq: number = chordMm * chordMm;
    for (let m: number = anchor + 1; m < candidate; ++m) {
      const t: number = (stations[m]! - stations[anchor]!) / span;
      const s: number = 1 - t;
      const mRow: Float64Array = rows[m]!;
      for (let p: number = 0; p < phaseCount; ++p) {
        const off: number = 3 * p;
        const dx: number =
          mRow[off]! -
          (s * aRow[off]! + t * bRow[off]!);
        const dy: number =
          mRow[off + 1]! -
          (s * aRow[off + 1]! + t * bRow[off + 1]!);
        const dz: number =
          mRow[off + 2]! -
          (s * aRow[off + 2]! + t * bRow[off + 2]!);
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
      if (cand > anchor + 1 && !belowFloor) {
        if (limits.chordMm <= 0) break;
        const failure: ReturnType<typeof sampleRows> = sampleRows(anchor, cand);
        if (failure !== undefined) return failure;
        if (!withinChord(anchor, cand, limits.chordMm)) break;
      }
      best = cand;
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
    for (let i: number = anchor; i < best && i < nextRow; ++i) {
      const row: Float64Array | undefined = rows[i];
      if (row !== undefined) spare.push(row);
      rows[i] = undefined;
    }
    anchor = best;
  }

  return warnings === undefined
    ? { success: true, value: out }
    : { success: true, value: out, warnings };
}

/** Active millimetre thinning bounds over one candidate station span. */
interface IActiveSpanLimits {
  readonly chordMm: number;
  readonly minStepMm: number;
  readonly maxStepMm: number;
}
