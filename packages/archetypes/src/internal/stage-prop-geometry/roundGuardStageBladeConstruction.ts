import { AutoMovieCoreVector3 } from "@automovie/core";

import type { IStageBladeConstructionProfile } from "./IStageBladeConstructionProfile";
import type { StageBladeConstructionDecorate } from "./StageBladeConstructionDecorate";

/**
 * Add the cylindrical guard used by fencing and practice silhouettes.
 */
export function roundGuardStageBladeConstruction(
  builder: Parameters<StageBladeConstructionDecorate>[0],
  profile: IStageBladeConstructionProfile,
): void {
  const { gripLength, guardRadius, guardDepth }: IStageBladeConstructionProfile = profile;
  builder.rod(
    "guard",
    guardRadius,
    AutoMovieCoreVector3.create(0, gripLength, 0),
    AutoMovieCoreVector3.create(0, gripLength + guardDepth, 0),
    { color: "#6f6687" },
  );
}
