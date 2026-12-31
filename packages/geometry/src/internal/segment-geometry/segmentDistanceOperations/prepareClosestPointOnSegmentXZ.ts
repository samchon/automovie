import type { IAutoMovieVector3 } from "@automovie/interface";

import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";
import { closestPreparedSegmentPoints } from "../closestPreparedSegmentPoints";
import { segmentFromEndpoints } from "../segmentFromEndpoints";
import { segmentResidualDistance } from "../segmentResidualDistance";
import { solveClosestSegmentParameters } from "../solveClosestSegmentParameters";

const SAFE_SPAN_RATIO: number = powerOfTwo(-500);

/**
 * Prepare the closest horizontal point on the closed start/end segment, with
 * returned Y zero. Exact coincident endpoints remain a point; every nonzero
 * span remains a segment. Coordinates share one metre frame. The shared
 * segment query's finite arithmetic admission and binary64 witness precision
 * apply after height is discarded.
 */
export function prepareClosestPointOnSegmentXZ(
  start: Pick<IAutoMovieVector3, "x" | "z">,
  end: Pick<IAutoMovieVector3, "x" | "z">,
): (point: Pick<IAutoMovieVector3, "x" | "z">) => IAutoMovieVector3 {
  const flatStart: IAutoMovieVector3 = { x: start.x, y: 0, z: start.z };
  const flatEnd: IAutoMovieVector3 = { x: end.x, y: 0, z: end.z };
  const flat = segmentFromEndpoints(flatStart, flatEnd);
  // On an axis-aligned segment the interior witness is the query
  // coordinate itself. Reconstructing start + t * span can move even a
  // point exactly on a support line by a representable step.
  const axis = flatStart.z === flatEnd.z ? "x" : flatStart.x === flatEnd.x ? "z" : undefined;
  if (axis) {
    const low: number = Math.min(flatStart[axis], flatEnd[axis]);
    const high: number = Math.max(flatStart[axis], flatEnd[axis]);
    const span: number = Math.abs(flat.span[axis]);
    // An overflowing span must still refuse at query time.
    if (span !== Infinity)
      return (point: Pick<IAutoMovieVector3, "x" | "z">): IAutoMovieVector3 => {
        const px: number = point.x;
        const pz: number = point.z;
        const reach: number = Math.max(
          Math.abs(px - flatStart.x),
          Math.abs(pz - flatStart.z),
        );
        // A span at least 2^-500 of the reach has a normal scaled square.
        // Delegate possible loss of that square or overflow of a difference.
        if (reach === Infinity || (span > 0 && span < reach * SAFE_SPAN_RATIO)) {
          const query: IAutoMovieVector3 = { x: px, y: 0, z: pz };
          solveClosestSegmentParameters(segmentFromEndpoints(query, query), flat);
        }
        const value: number = Math.max(low, Math.min(high, axis === "x" ? px : pz));
        const witness: IAutoMovieVector3 = axis === "x"
          ? { x: value, y: 0, z: flatStart.z }
          : { x: flatStart.x, y: 0, z: value };
        // Clamping cannot increase either offset from the start. Only the
        // upper range can overflow the norm of the two remaining offsets.
        if (reach > Number.MAX_VALUE / 2)
          segmentResidualDistance(px - witness.x, 0, pz - witness.z);
        return witness;
      };
  }
  return (point: Pick<IAutoMovieVector3, "x" | "z">): IAutoMovieVector3 => {
    const query: IAutoMovieVector3 = { x: point.x, y: 0, z: point.z };
    return closestPreparedSegmentPoints(
      segmentFromEndpoints(query, query),
      flat,
    ).pointB;
  };
}
