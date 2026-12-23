import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";

/** The authored colour that tells the shoe from the sock. */
export const STAGE_FOOTWEAR_TINTS: Readonly<
  Record<AutoMovieArchetypeStageFootwear.Kind, string>
> = { shoe: "#375d88", sock: "#a4645c" };
