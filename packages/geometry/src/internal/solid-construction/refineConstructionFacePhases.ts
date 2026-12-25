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
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySegmentGeometryOperations from "../../operations/AutoMovieGeometrySegmentGeometryOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { constructionProbeIndex } from "./constructionProbeIndex";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const segmentShare = AutoMovieGeometrySegmentGeometryOperations.segmentShare;
const solidSurfacePoint = AutoMovieGeometrySolidTraceOperations.solidSurfacePoint;
const CONSTRUCTION_VIEWS_SCALE = AutoMovieGeometryConstructionViews.SCALE;

/**
 * Split each draw chord at its worst omitted source meridian over all
 * stations. Recheck both child chords, including the closing arc. The
 * linear deflection test follows OCCT GCPnts_TangentialDeflection. A
 * shallow ridge can violate it even when the angular change is small.
 */
export function refineConstructionFacePhases(
  surface: IAutoMovieSolidSurface,
  stations: readonly number[],
  source: readonly number[],
  requested: readonly number[],
  spec: IAutoMovieGeometryRealization.IFaceGrid,
  columns: Map<number, Float64Array>,
  cachedRings?: ReadonlyMap<number, readonly AutoMovieVector3Tuple[]>,
): IAutoMovieResult<number[], IAutoMovieGeometryError, null> {
  const period = surface.period;
  const kept = new Set(requested);
  for (const [index, v] of (spec.requiredPhases ?? []).entries()) {
    if (period === undefined
      ? v < source[0]! || v > source[source.length - 1]!
      : v < 0 || v >= period)
      return refuseGeometry("construction", "The required meridian lies outside the face chart.", {
        path: `$input.grid.${surface.name}.requiredPhases[${index}]`,
        value: v,
        expected: period === undefined ? `[${source[0]}, ${source[source.length - 1]}]` : `[0, ${period})`,
        fix: "Give the meridian in this face's angular domain, in radians.",
      });
    kept.add(v);
  }
  const sorted = (values: Set<number>): number[] => [...values].sort(
    (a, b) => a - b,
  );
  if (spec.phaseChord === undefined || source.every((v) => kept.has(v)))
    return { success: true, value: sorted(kept) };
  const phases = sorted(new Set([...kept, ...source]));
  const limit = (spec.phaseChord * CONSTRUCTION_VIEWS_SCALE) ** 2;
  let warnings: IAutoMovieGeometryError[] | undefined;
  const buffers = phases.map((v) => {
    const column = new Float64Array(3 * stations.length);
    columns.set(v, column);
    return column;
  });
  // Consume every meridian before the loft evicts this station's sampler.
  let indices: Int32Array | undefined;
  for (let i = 0; i < stations.length; ++i) {
    const u = stations[i]!;
    const ring = cachedRings?.get(u);
    if (ring !== undefined)
      indices ??= Int32Array.from(phases, constructionProbeIndex);
    for (let j = 0; j < phases.length; ++j) {
      const cached = ring?.[indices![j]!];
      if (cached !== undefined) {
        buffers[j]!.set(cached, 3 * i);
        continue;
      }
      const read = solidSurfacePoint(surface, u, phases[j]!);
      if (read.warnings !== undefined)
        for (const warning of read.warnings) (warnings ??= []).push(warning);
      if (!read.success)
        return warnings === undefined ? read : { ...read, warnings };
      buffers[j]!.set(read.value, 3 * i);
    }
  }
  if (period !== undefined) phases.push(phases[0]!);
  const spans: [number, number][] = [];
  let start = 0;
  for (let i = 1; i < phases.length; ++i)
    if (kept.has(phases[i]!)) {
      if (i > start + 1) spans.push([start, i]);
      start = i;
    }
  while (spans.length > 0) {
    const [lo, hi] = spans.pop()!;
    const a = columns.get(phases[lo]!)!;
    const b = columns.get(phases[hi]!)!;
    let worst = limit;
    let split = -1;
    for (let k = lo + 1; k < hi; ++k) {
      const p = columns.get(phases[k]!)!;
      for (let i = 0; i < a.length; i += 3) {
        const x = b[i]! - a[i]!;
        const y = b[i + 1]! - a[i + 1]!;
        const z = b[i + 2]! - a[i + 2]!;
        const u = p[i]! - a[i]!;
        const v = p[i + 1]! - a[i + 1]!;
        const w = p[i + 2]! - a[i + 2]!;
        const t = segmentShare(x * u + y * v + z * w, x * x + y * y + z * z);
        const error = (u - t * x) ** 2 + (v - t * y) ** 2 + (w - t * z) ** 2;
        if (error > worst) {
          worst = error;
          split = k;
        }
      }
    }
    if (split < 0) continue;
    kept.add(phases[split]!);
    if (split > lo + 1) spans.push([lo, split]);
    if (hi > split + 1) spans.push([split, hi]);
  }
  for (const v of columns.keys()) if (!kept.has(v)) columns.delete(v);
  return {
    success: true,
    value: sorted(kept),
    ...(warnings === undefined ? {} : { warnings }),
  };
}
