import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * The ankle's plantarflexion limit, degrees: the lesser of the two feet's in
 * the range table (`AutoMovieEngineDefaultHumanoidRom`, the AAOS norm of 50 as
 * `AutoMovieEngineAnkleDorsiflexion` relays it).
 */
export const WALK_LEG_PLANTAR: number = Math.min(
  ...(["leftFoot", "rightFoot"] as const).map((bone: "leftFoot" | "rightFoot"): number => {
    const flexion: IAutoMovieAngleRange | null | undefined =
      AutoMovieEngineDefaultHumanoidRom[bone]?.flexion;
    if (flexion === null || flexion === undefined)
      throw new Error(`The range-of-motion table gives ${bone} no flexion`);
    return -flexion.min;
  }),
);
