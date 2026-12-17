import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * How far any point of each segment of a body moved from a motion's first
 * grid instant to each later one, at most.
 * Parameter m: The body's model.
 * Parameter origins: When given, accumulate directly in this shared
 * translating frame. Partners supply the same origins for both bodies.
 * Returns: The reader on the body's placed segments at each grid instant, in
 * grid order: per instant, per segment, metres: the sum over the grid steps
 * before it of the segment's travel over that step; zero at the first
 * instant. Between instants `a < b` a segment's points moved no more than
 * its value at `b` less its value at `a`.
 *
 * For self-contact, the optional relative table accumulates the same
 * bound in a frame translating with the first segment. This common
 * translation leaves every pair distance unchanged. Both segments of
 * a pair must use the same frame, never one minimum per segment.
 */
export function prepareTravel(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  origins?: readonly IAutoMovieVector3[],
): (
  frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  relative?: Float64Array[],
) => Float64Array[] {
  const extents: readonly number[] = m.parts.map(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart): number =>
      part.extent,
  );
  return (
    frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
    relative?: Float64Array[],
  ): Float64Array[] => {
    const out: Float64Array[] = [];
    for (let k: number = 0; k < frames.length; k++) {
      const sum: Float64Array = new Float64Array(extents.length);
      const local: Float64Array | undefined = origins !== undefined
        ? sum
        : relative === undefined
          ? undefined
          : new Float64Array(extents.length);
      if (relative !== undefined) relative[k] = local!;
      if (k > 0) {
        const before: Float64Array = out[k - 1]!;
        for (let s: number = 0; s < extents.length; s++) {
          const a: IAutoMovieMotionHumanColliders.IPlaced = frames[k - 1]![s]!;
          const b: IAutoMovieMotionHumanColliders.IPlaced = frames[k]![s]!;
          const left: IAutoMovieQuaternion = a.pose.rotation;
          const right: IAutoMovieQuaternion = b.pose.rotation;
          // Equal orientations have exactly zero chord. Multiplying by
          // the inverse here can invent a small movement through rounding.
          let rotation: number = 0;
          if (
            left.x !== right.x ||
            left.y !== right.y ||
            left.z !== right.z ||
            left.w !== right.w
          ) {
            const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
              right,
              AutoMovieCoreQuaternion.inverse(left),
            );
            rotation = 2 * Math.hypot(turn.x, turn.y, turn.z) * extents[s]!;
          }
          const p: IAutoMovieVector3 = a.pose.position;
          const q: IAutoMovieVector3 = b.pose.position;
          if (origins === undefined)
            sum[s] =
              before[s]! + AutoMovieCoreVector3.distance(p, q) + rotation;
          if (local !== undefined) {
            const u: IAutoMovieVector3 = origins?.[k -
              1] ??
              frames[k -
              1]![0]!.pose.position;
            const v: IAutoMovieVector3 = origins?.[k] ??
              frames[k]![0]!.pose.position;
            const first: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
              p,
              u,
            );
            const last: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(q, v);
            // Bound rounding in the two origin subtractions, their
            // difference and its norm. Each input coordinate is at most
            // scale, so 32 binary64 spacings cover all three axes.
            const scale: number = Math.max(
              1,
              Math.abs(p.x),
              Math.abs(p.y),
              Math.abs(p.z),
              Math.abs(q.x),
              Math.abs(q.y),
              Math.abs(q.z),
              Math.abs(u.x),
              Math.abs(u.y),
              Math.abs(u.z),
              Math.abs(v.x),
              Math.abs(v.y),
              Math.abs(v.z),
            );
            const prior: Float64Array = origins === undefined
              ? relative![k - 1]!
              : before;
            local[s] = prior[s]! + AutoMovieCoreVector3.distance(first, last) +
              rotation + 32 * Number.EPSILON * scale;
          }
        }
      }
      out.push(sum);
    }
    return out;
  };
}
