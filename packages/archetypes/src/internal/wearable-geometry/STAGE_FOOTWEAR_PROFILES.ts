import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import type { IStageFootwearProfile } from "./IStageFootwearProfile";

/**
 * The coarse shoe and the thinner soft-looking sock are the same geometric
 * family.
 */
export const STAGE_FOOTWEAR_PROFILES: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Kind, IStageFootwearProfile>
> = {
  shoe: { thickness: 0.012, tint: "#375d88", mass: 0.24 },
  sock: { thickness: 0.004, tint: "#a4645c", mass: 0.04 },
};
