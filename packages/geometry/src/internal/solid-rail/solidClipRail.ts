import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometrySolidClip } from "../../geometry/solid/AutoMovieGeometrySolidClip";
import type { IAutoMovieSolidBody } from "../../geometry/solid/IAutoMovieSolidBody";
import type { IAutoMovieSolidClip } from "../../geometry/solid/IAutoMovieSolidClip";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { SOLID_CLIP_BISECTIONS } from "./SOLID_CLIP_BISECTIONS";
import { SOLID_CLIP_CROSSING } from "./SOLID_CLIP_CROSSING";
import { solidClipSeam } from "./solidClipSeam";
import { hypotBinary64 } from "../binary64/binary64Operations";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const solidMeshWriteOwner = AutoMovieGeometrySolidMeshOperations.solidMeshWriteOwner;
const solidMeshWriteVertex = AutoMovieGeometrySolidMeshOperations.solidMeshWriteVertex;
const solidSurfacePoint = AutoMovieGeometrySolidTraceOperations.solidSurfacePoint;

export function solidClipRail(
  body: IAutoMovieSolidBody.IBody,
  join: AutoMovieGeometrySolidClip.IJoin,
  blend: AutoMovieGeometrySolidClip.IColumns,
  index: number[],
  count: number,
): IAutoMovieResult<IAutoMovieSolidClip.IRailPoint[], IAutoMovieGeometryError, null> {
  const faces: number[] = (
    blend.host.faces ?? blend.host.chart.map((): number => 0)
  ).map((f: number): number => index[f]!);
  const warnings: IAutoMovieGeometryError[] = [];
  /** Return a source failure with any warnings read before it. */
  function fail(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieGeometryError>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
    if (failure.warnings !== undefined) warnings.push(...failure.warnings);
    return warnings.length === 0 ? failure : { ...failure, warnings };
  }
  /** Build a rail point on a face at its chart point and phase. */
  function point(
    face: number,
    chart: [number, number],
    phase: number,
    across?: [number, number],
  ): IAutoMovieResult<IPreparedRailPoint, IAutoMovieGeometryError, null> {
    const surface: IAutoMovieSolidSurface = body.faces[face]!.surface;
    const sampled: ReturnType<typeof solidSurfacePoint> = solidSurfacePoint(
      surface,
      chart[0],
      chart[1],
    );
    if (!sampled.success) return sampled;
    if (sampled.warnings !== undefined) warnings.push(...sampled.warnings);
    return {
      success: true,
      value: {
        point: {
          phase,
          faces: [face],
          chart: new Map([[face, chart]]),
          ...(across !== undefined ? { across } : {}),
        },
        position: [sampled.value[0], sampled.value[1], sampled.value[2]],
        surface,
        uv: chart,
      },
    };
  }
  /** Read a join sample and accumulate warnings in the order requested. */
  function sample(
    t: number,
  ): ReturnType<AutoMovieGeometrySolidClip.IJoin["rail"]> {
    const read = join.rail(t);
    if (read.success && read.warnings !== undefined)
      warnings.push(...read.warnings);
    return read;
  }
  const prepared: IPreparedRailPoint[] = [];
  for (let k: number = 0; k < count; k++) {
    const column = point(
      faces[k]!,
      blend.host.chart[k]!,
      (2 * Math.PI * k) / count,
      blend.across[k]!,
    );
    if (!column.success) return fail(column);
    prepared.push(column.value);
    const next: number = faces[(k + 1) % count]!;
    if (next === faces[k]) continue;

    // The crossing: the last parameter on this face and the first on the next.
    const lo: number = blend.seed + (2 * Math.PI * k) / count;
    const hi: number = blend.seed + (2 * Math.PI * (k + 1)) / count;
    const first = sample(lo);
    if (!first.success) return fail(first);
    const last = sample(hi);
    if (!last.success) return fail(last);
    if (first.value === null || last.value === null)
      return fail(refuseGeometry("construction", `no rail at the column ${first.value === null ? `t ${lo}` : `t ${hi}`} beside the crossing from face ${faces[k]} to face ${next}`));
    const failure = cross(
      faces[k]!,
      next,
      lo,
      hi,
      first.value,
      last.value,
      new Set([faces[k]!, next]),
    );
    if (failure !== null) return failure;
  }

  // A narrow band can lie wholly between two columns. A sample on it
  // brackets two crossings, each subject to the same seam and gap tests.
  function cross(
    face: number,
    next: number,
    lo: number,
    hi: number,
    low: AutoMovieGeometrySolidClip.ISample,
    high: AutoMovieGeometrySolidClip.ISample,
    seen: Set<number>,
  ): ReturnType<typeof fail> | null {
    function split(
      t: number,
      sample: AutoMovieGeometrySolidClip.ISample & { across?: [number, number] },
    ): ReturnType<typeof fail> | null {
      const via: number = index[sample.hostFace]!;
      if (t <= lo || t >= hi || seen.has(via))
        return fail(refuseGeometry("construction", `unresolved rail crossing on face ${via} at t ${t}`));
      seen.add(via);
      const failure = cross(face, via, lo, t, low, sample, seen);
      if (failure !== null) return failure;
      const at = point(via, sample.host, t - blend.seed, sample.across);
      if (!at.success) return fail(at);
      prepared.push(at.value);
      return cross(via, next, t, hi, sample, high, seen);
    }
    for (
      let i: number = 0;
      i < SOLID_CLIP_BISECTIONS;
      i++
    ) {
      const m: number = (lo + hi) / 2;
      const middle = sample(m);
      if (!middle.success) return fail(middle);
      const r = middle.value;
      if (
        r !== null &&
        index[r.hostFace] !== face &&
        index[r.hostFace] !== next
      )
        return split(m, r);
      // At the crossing itself the rail may stand on the boundary of both
      // faces and settle on neither; once the bracket is a millionth of a
      // column the two ends already place the crossing.
      if (r === null) {
        if (hi - lo <= (1e-6 * 2 * Math.PI) / count) break;

        // The rail settles on neither face over a stretch of the parameter
        // round the crossing. Each end of that stretch is found from its own
        // side; the crossing is placed when the rail's two ends there are one
        // world point within `CROSSING` mm, or when both lie on the faces'
        // shared boundary as closely as the boundary's two readings do (the
        // sliver between them is the stretch, which grows many times longer
        // than the ends' distance off the seam where the rail runs along the
        // boundary at a grazing angle).
        let dead: [number, number] = [m, m];
        for (let j: number = 0; j < SOLID_CLIP_BISECTIONS; j++) {
          const a: number = (lo + dead[0]) / 2;
          const left = sample(a);
          if (!left.success) return fail(left);
          const ra = left.value;
          if (ra === null) dead = [a, dead[1]];
          else if (index[ra.hostFace] === face) {
            lo = a;
            low = ra;
          } else if (index[ra.hostFace] !== next) return split(a, ra);
          else break;
        }
        for (let j: number = 0; j < SOLID_CLIP_BISECTIONS; j++) {
          const b: number = (dead[1] + hi) / 2;
          const right = sample(b);
          if (!right.success) return fail(right);
          const rb = right.value;
          if (rb === null) dead = [dead[0], b];
          else if (index[rb.hostFace] === next) {
            hi = b;
            high = rb;
          } else if (index[rb.hostFace] !== face) return split(b, rb);
          else break;
        }
        const gap: number = hypotBinary64(
          high!.hostPoint[0] - low!.hostPoint[0],
          high!.hostPoint[1] - low!.hostPoint[1],
          high!.hostPoint[2] - low!.hostPoint[2],
        );
        const adjacent: boolean =
          index[low!.hostFace] === face &&
          index[high!.hostFace] === next;
        if (adjacent && gap <= SOLID_CLIP_CROSSING) break;
        const off: ReturnType<typeof solidClipSeam> = solidClipSeam(
          body,
          face,
          next,
          low!,
          high!,
        );
        if (!off.success) return fail(off);
        if (off.warnings !== undefined) warnings.push(...off.warnings);
        const { ends, seam } = off.value;
        if (adjacent && ends <= seam + SOLID_CLIP_CROSSING) break;
        return fail(
          refuseGeometry(
            "construction",
            `no rail at t ${m}, between the columns at t ${lo} and ${hi} where the rail leaves face ${face} for face ${next} (its two ends stand ${gap} mm apart and ${ends} mm off the seam, which stands ${seam} mm off its chord)`,
          ),
        );
      }
      if (index[r.hostFace] === face) {
        lo = m;
        low = r;
      } else {
        hi = m;
        high = r;
      }
    }
    if (index[low.hostFace] !== face || index[high.hostFace] !== next)
      return fail(refuseGeometry("construction", `the rail's crossing from face ${face} to face ${next} lands on faces ${index[low.hostFace]} and ${index[high.hostFace]} (t ${lo} to ${hi})`));
    const established = point(
      face,
      [low.host[0], low.host[1]],
      (lo + hi) / 2 - blend.seed,
    );
    if (!established.success) return fail(established);
    const crossing = established.value.point;
    crossing.faces.push(index[high.hostFace]!);
    crossing.chart.set(index[high.hostFace]!, [high.host[0], high.host[1]]);

    prepared.push(established.value);
    return null;
  }
  const value = prepared.map(
    ({ point, position, surface, uv }): IAutoMovieSolidClip.IRailPoint => ({
      ...point,
      vertex: solidMeshWriteVertex(
        body.mesh,
        position,
        solidMeshWriteOwner(body.mesh, surface),
        uv[0],
        uv[1],
      ),
    }),
  );
  return warnings.length === 0
    ? { success: true, value }
    : { success: true, value, warnings };
}

/** Rail information prepared before publishing any vertex into the body. */
interface IPreparedRailPoint {
  point: Omit<IAutoMovieSolidClip.IRailPoint, "vertex">;
  position: AutoMovieVector3Tuple;
  surface: IAutoMovieSolidSurface;
  uv: [number, number];
}
