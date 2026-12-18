import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

/**
 * The back leg between its middle and the narrowest part of the crotch, as each
 * face walks it counterclockwise.
 */
export const BRIEFS_BACK_LEG: Readonly<
  Record<"front" | "back", IAutoMovieGarmentDeclaration.ICurve>
> = {
  front: { from: "middle", bend: ["middleIn", "gussetBack"], to: "gusset" },
  back: { from: "gusset", bend: ["gussetBack", "middleIn"], to: "middle" },
};
