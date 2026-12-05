import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * The furthest a planted leg's line leans to the side of its foot before the
 * foot rolls onto its edge, degrees: the ankle's inversion and eversion in
 * the range table (`AutoMovieEngineDefaultHumanoidRom`, 25° each way on either foot, the
 * least taken).
 */
export const WALK_REACH_STANCE_SIDE: number = Math.min(
  ...(["leftFoot", "rightFoot"] as const).flatMap(
    (bone: "leftFoot" | "rightFoot"): number[] => {
      const abduction: IAutoMovieAngleRange | null | undefined =
        AutoMovieEngineDefaultHumanoidRom[bone]?.abduction;
      if (abduction === null || abduction === undefined)
        throw new Error(
          `The range-of-motion table gives ${bone} no inversion or eversion`,
        );
      return [-abduction.min, abduction.max];
    },
  ),
);
