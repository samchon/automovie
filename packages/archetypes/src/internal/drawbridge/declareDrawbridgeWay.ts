import type { IAutoMovieEnvironmentWay } from "@automovie/interface";

import type { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";

/** The middle line of the lowered leaf, which its joint opens and closes. */
export function declareDrawbridgeWay(
  { id = "top", ...ends }: AutoMovieArchetypeDrawbridge.IWayProps,
): IAutoMovieEnvironmentWay {
  return { id, ...ends, points: ["heel", "top", "toe"], joints: ["leaf"] };
}
