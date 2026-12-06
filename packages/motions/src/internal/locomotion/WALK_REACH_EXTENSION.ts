import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieAngleRange } from "@automovie/interface";

import { WALK_LEG_ANKLE } from "./WALK_LEG_ANKLE";

/**
 * The largest extension, degrees, of a leg's thigh, swinging or planted: the
 * hip's extension in the range table (`AutoMovieEngineDefaultHumanoidRom`, 30° on either
 * hip, the lesser taken), kept inside by the margin a foot keeps inside its
 * ankle's range (`walkLeg.ANKLE`); the ankle trails further by the knee's
 * bend.
 */
export const WALK_REACH_EXTENSION: number =
  Math.min(
    ...(["leftUpperLeg", "rightUpperLeg"] as const).map(
      (bone: "leftUpperLeg" | "rightUpperLeg"): number => {
        const flexion: IAutoMovieAngleRange | null | undefined =
          AutoMovieEngineDefaultHumanoidRom[bone]?.flexion;
        if (flexion === null || flexion === undefined)
          throw new Error(
            `The range-of-motion table gives ${bone} no flexion`,
          );
        return -flexion.min;
      },
    ),
  ) - WALK_LEG_ANKLE;
