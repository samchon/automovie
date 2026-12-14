import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanFootHeadingPitch } from "../foot-support/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../foot-support/humanFootHeadingPitch";
import { prepareWalkLegAnkleRangeAt as ankleRangeAt } from "./prepareWalkLegAnkleRangeAt";
import { prepareWalkLegLean } from "./prepareWalkLegLean";

/**
 * Prepare one exact heading through a foot's repeated ankle-clearance trials:
 * a foot that bears no weight, its rotation kept inside the unloaded ankle's
 * range relative to its shank (`AutoMovieEngineAnkleDorsiflexion.unloaded` and `PLANTAR`),
 * less `ANKLE`.
 * Parameter body: The measured leg geometry, fixed through the trials.
 * Returns: By the foot heading in degrees at a trial loop's start, the rotation
 * clamp for a hip, an ankle and a foot rotation; a rotation of another heading
 * takes its own lean instead of the fixed heading's.
 */
export function prepareWalkLegAnkleRange(
  body: IAutoMovieMotionHumanBody,
  smooth: boolean = false,
): (
  heading: number,
) => (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  const leanOf: ReturnType<typeof prepareWalkLegLean> =
    prepareWalkLegLean(body, smooth);
  return (heading: number) => {
    const prepared: ReturnType<typeof leanOf> = leanOf(heading);
    return (
      hip: IAutoMovieVector3,
      ankle: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const direction: IHumanFootHeadingPitch =
        humanFootHeadingPitch(rotation);
      return ankleRangeAt(
        hip,
        ankle,
        rotation,
        direction,
        Object.is(direction.heading, heading)
          ? prepared
          : leanOf(direction.heading),
        smooth,
      );
    };
  };
}
