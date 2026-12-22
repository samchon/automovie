import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import type { IStageFootwearProfile } from "./IStageFootwearProfile";

/** The authored wall and colour that tell the shoe from the thinner sock. */
export const STAGE_FOOTWEAR_PROFILES: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Kind, IStageFootwearProfile>
> = {
  shoe: { thickness: 0.012, tint: "#375d88" },
  sock: { thickness: 0.004, tint: "#a4645c" },
};
