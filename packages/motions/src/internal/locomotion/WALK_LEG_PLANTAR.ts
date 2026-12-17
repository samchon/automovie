import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import type { IAutoMovieAngleRange } from "@automovie/interface";

/**
 * The ankle's plantarflexion limit, degrees: the lesser of the two feet's in
 * the range table (`AutoMovieCoreDefaultHumanoidRom`, the AAOS norm of 50 as
 * `AutoMovieCoreAnkleDorsiflexion` relays it).
 */
export const WALK_LEG_PLANTAR: number = Math.min(
  ...(["leftFoot", "rightFoot"] as const).map((
    bone: "leftFoot" | "rightFoot",
  ): number => {
    const flexion: IAutoMovieAngleRange | null | undefined =
      AutoMovieCoreDefaultHumanoidRom[bone]?.flexion;
    if (flexion === null || flexion === undefined)
      throw new Error(`The range-of-motion table gives ${bone} no flexion`);
    return -flexion.min;
  }),
);
