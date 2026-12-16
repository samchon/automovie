import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanRope,
} from "@automovie/interface";

import { ropeSwing } from "../human-reaction/fall/stunt-fall-pose/ropeSwing";
import type { prepareHumanBaseOnly } from "../part-composition/prepareHumanBaseOnly";
import { placeRopeSwing } from "./placeRopeSwing";
import { prepareRopeLevel } from "./prepareRopeLevel";
import { prepareRopeUpright } from "./prepareRopeUpright";

/**
 * Prepare a rope crossing by its kind: a climb or a descent of an upright rope, a
 * traverse of a level one, or a swing to a landing.
 * Parameter context: The action's context.
 * Returns: The prepared crossing.
 * From the selected crossing when the rope cannot carry
 * it.
 */
export function planRope(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRope.IParams>,
): ReturnType<typeof prepareHumanBaseOnly> {
  const p: IAutoMovieMotionHumanRope.IParams = context.params;
  switch (p.kind) {
    case "climb":
    case "descend":
      // Only a hand-over-hand crossing declares that it yields no channel;
      // a styled descent binds no yields.
      return prepareRopeUpright(
        context,
        p,
        p.kind === "descend" && p.style !== undefined ? {} : { yields: [] },
      );
    case "traverse":
      return prepareRopeLevel(context, p, { yields: [] });
    case "swing": {
      const planned: ReturnType<typeof ropeSwing> = ropeSwing(context, p);
      if (!planned.success) return planned;
      return placeRopeSwing(context, planned.value, { yields: [] }, planned);
    }
  }
}
