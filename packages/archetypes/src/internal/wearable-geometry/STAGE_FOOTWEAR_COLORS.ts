import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";

/** Authored colors of a piece of stage footwear, which its author may replace. */
export const STAGE_FOOTWEAR_COLORS: Readonly<
  Record<
    AutoMovieArchetypeStageFootwear.Kind,
    Readonly<Record<AutoMovieArchetypeStageFootwear.Colored, string>>
  >
> = {
  shoe: { upper: "#375d88", pull: "#eaaf54" },
  sock: { upper: "#a4645c", pull: "#eaaf54" },
};
