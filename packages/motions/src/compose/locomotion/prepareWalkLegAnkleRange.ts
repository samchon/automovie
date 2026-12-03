import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import type { IHumanFootHeadingPitch } from "../../posture/internal/IHumanFootHeadingPitch";
import { humanFootHeadingPitch } from "../../posture/internal/humanFootHeadingPitch";
import { WALK_LEG_ANKLE } from "./WALK_LEG_ANKLE";
import { WALK_LEG_PLANTAR } from "./WALK_LEG_PLANTAR";
import { prepareWalkLegLean } from "./prepareWalkLegLean";

/*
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
): (
  heading: number,
) => (
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  const leanOf: ReturnType<typeof prepareWalkLegLean> =
    prepareWalkLegLean(body);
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
      );
    };
  };
}

/*
 * The unloaded ankle's clamp of a foot's pitch against its shank's lean,
 * under a prepared heading.
 */
function ankleRangeAt(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  direction: IHumanFootHeadingPitch,
  lean: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
): IAutoMovieQuaternion {
  const shank: number = lean(hip, ankle);
  const pitch: number = direction.pitch;
  const clamped: number = Math.min(
    -shank + AutoMovieEngineAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE,
    Math.max(-shank - WALK_LEG_PLANTAR + WALK_LEG_ANKLE, pitch),
  );
  return clamped === pitch
    ? rotation
    : HumanFootRotation(direction.heading, clamped);
}
