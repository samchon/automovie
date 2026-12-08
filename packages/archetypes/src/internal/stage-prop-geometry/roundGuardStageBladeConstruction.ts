import { AutoMovieEngineVector3 } from "@automovie/engine";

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
    AutoMovieEngineVector3.create(0, gripLength, 0),
    AutoMovieEngineVector3.create(0, gripLength + guardDepth, 0),
    { color: "#6f6687" },
  );
}
