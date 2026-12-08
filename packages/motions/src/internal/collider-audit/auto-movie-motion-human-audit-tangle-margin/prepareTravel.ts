import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/**
 * How far any point of each segment of a body moved from a motion's first
 * grid instant to each later one, at most.
 * Parameter m: The body's model.
 * Returns: The reader on the body's placed segments at each grid instant, in
 * grid order: per instant, per segment, metres: the sum over the grid steps
 * before it of the segment's travel over that step; zero at the first
 * instant. Between instants `a < b` a segment's points moved no more than
 * its value at `b` less its value at `a`.
 */
export function prepareTravel(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
): (
  frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
) => Float64Array[] {
  const extents: readonly number[] = m.parts.map(
    (part: IAutoMovieMotionHumanAuditTangleModel.IPart): number =>
      part.extent,
  );
  return (
    frames: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  ): Float64Array[] => {
    const out: Float64Array[] = [];
    for (let k: number = 0; k < frames.length; k++) {
      const sum: Float64Array = new Float64Array(extents.length);
      if (k > 0) {
        const before: Float64Array = out[k - 1]!;
        for (let s: number = 0; s < extents.length; s++) {
          const a: IAutoMovieMotionHumanColliders.IPlaced = frames[k - 1]![s]!;
          const b: IAutoMovieMotionHumanColliders.IPlaced = frames[k]![s]!;
          const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
            b.pose.rotation,
            AutoMovieEngineQuaternion.inverse(a.pose.rotation),
          );
          sum[s] =
            before[s]! +
            AutoMovieEngineVector3.distance(a.pose.position, b.pose.position) +
            2 * Math.hypot(turn.x, turn.y, turn.z) * extents[s]!;
        }
      }
      out.push(sum);
    }
    return out;
  };
}
