import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import { readHumanBone } from "../../body-kinematics/readHumanBone";

import type { IAbduction as IHumanForceTrunkAbduction } from "./IAbduction";

export function abductionOf(
  body: Pick<IAutoMovieMotionHumanBody, "bones">,
  bone: "spine" | "chest",
): IHumanForceTrunkAbduction | null {
  return (
    AutoMovieEngineKinematics.getConstraint(
      bone,
      readHumanBone(body, bone)?.constraint ?? null,
    )?.abduction ?? null
  );
}
