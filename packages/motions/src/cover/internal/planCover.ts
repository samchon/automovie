import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanCover,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { coverBreach } from "./coverBreach";
import { coverPeek } from "./coverPeek";
import { coverTravel } from "./coverTravel";

/*
 * Plan a cover move by its kind: a peek past a wall's end, a sidle along its
 * face, a crouched pass under a window, or a breach of a door. The peek is an
 * authored act composed here; the travels and the breach keep their plans
 * until their owners (a travelling base, the duck, a drive by a strike) have
 * bodies.
 * Parameter context: The action's context.
 * Returns: The move's plan.
 * Refuses from the selected move when its geometry does not fit.
 */
export function planCover(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCover.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanCover.IParams = context.params;
  switch (p.kind) {
    case "peek":
      return AutoMovieMotionHumanAuthoring.act(context, coverPeek(context, p));
    case "sidle":
      return coverTravel.sidle(context, p);
    case "window":
      return coverTravel.window(context, p);
    case "breach":
      return coverBreach(context, p);
  }
}
