import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";

/**
 * The edge the tow heads for, or a refusal.
 */
export function edgeOf(context: AquaticPostureContext): IAutoMovieVector3 {
  const at: IAutoMovieVector3 | undefined = context.params.at;
  if (at === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "at",
      value: null,
      reason: "a tow heads for a named edge or shore",
      fix: "give the edge point in at",
    });
  return at;
}
