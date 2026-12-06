import { AutoMovieEngineKinematics } from "@automovie/engine";

/** Keep a rig chart's refusal at the candidate that first uses it. */
export function prepareUpper(
  ...props: Parameters<typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation>
): ReturnType<typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation> {
  try {
    return AutoMovieEngineKinematics.prepareDecomposeJointRotation(...props);
  } catch (refused) {
    return (): never => {
      throw refused;
    };
  }
}
