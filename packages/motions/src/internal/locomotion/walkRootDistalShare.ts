import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

/**
 * Ankle-equivalent mass of one leg as a fraction of total body mass. The
 * segmental first moment about the hip determines how much moving an ankle
 * translates the whole centre in the straight-leg approximation.
 * Parameter body: The actor's neutral segment frames, masses and hip-to-ankle
 * span.
 * Returns: The mean of the two legs' equivalent mass fractions.
 */
export function walkRootDistalShare(body: IAutoMovieMotionHumanBody): number {
  let moment: number = 0;
  for (const segment of body.profile.segments) {
    if (!/^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/.test(segment.bone))
      continue;
    const centre: number =
      segment.neutral.position.y +
      AutoMovieEngineQuaternion.rotateVector(
        segment.neutral.rotation,
        segment.centerOfMass,
      ).y;
    moment += segment.mass * (body.measure.hipHeight - centre);
  }
  return (
    moment /
    (2 *
      body.profile.mass *
      (body.measure.hipHeight - body.measure.ankleHeight))
  );
}
