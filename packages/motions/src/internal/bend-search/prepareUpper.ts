import { AutoMovieCoreKinematics } from "@automovie/core";

/** Keep a rig chart's refusal at the candidate that first uses it. */
export function prepareUpper(
  ...props: Parameters<typeof AutoMovieCoreKinematics.prepareDecomposeJointRotation>
): ReturnType<typeof AutoMovieCoreKinematics.prepareDecomposeJointRotation> {
  try {
    return AutoMovieCoreKinematics.prepareDecomposeJointRotation(...props);
  } catch (refused) {
    return (): never => {
      throw refused;
    };
  }
}
