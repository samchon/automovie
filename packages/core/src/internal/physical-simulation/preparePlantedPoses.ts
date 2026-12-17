import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add as addVector3 } from "../vectors/vector3/add";
import type { ITrackPhysicalWorldPlantedLimb } from "./ITrackPhysicalWorldPlantedLimb";

/**
 * Prepare the planted poses of a body's segments: authored, each support limb's
 * carriers moved by the offset a landed recovery step left it.
 */
export function preparePlantedPoses(
  body: IAutoMoviePhysicalSimulationInput.IBody,
): (
  authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  state: IAutoMoviePhysicalRecoveryState | undefined,
) => Record<string, IAutoMovieRigidTransform> {
  const limbs: ITrackPhysicalWorldPlantedLimb[] = (body.balance?.pattern.limbs ?? []).map(
    (
      limb: IAutoMovieFootfallPattern["limbs"][number],
    ): ITrackPhysicalWorldPlantedLimb => ({
      bone: limb.bone,
      carriers: limb.contacts ?? [limb.bone],
    }),
  );
  return (
    authored: Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    state: IAutoMoviePhysicalRecoveryState | undefined,
  ): Record<string, IAutoMovieRigidTransform> => {
    const out: Record<string, IAutoMovieRigidTransform> = Object.create(null);
    for (const [bone, goal] of Object.entries(authored)) out[bone] = goal.pose;
    for (const limb of limbs) {
      const offset: IAutoMovieVector3 | undefined = state?.offsets[limb.bone];
      if (!offset) continue;
      for (const carrier of limb.carriers)
        if (out[carrier])
          out[carrier] = {
            position: addVector3(
              out[carrier]!.position,
              offset,
            ),
            rotation: out[carrier]!.rotation,
          };
    }
    return out;
  };
}
