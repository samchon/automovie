import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IFloorEntryStart } from "./IFloorEntryStart";
import { readFloorEntryPosture } from "./readFloorEntryPosture";
import { isStanding } from "./prepare-floor-entry-reference/isStanding";
import { referenceFrom } from "./prepare-floor-entry-reference/referenceFrom";

/**
 * Where a floor law starts: entered standing, the stance it stands in;
 * entered kneeling or crouched, an upright stance over the entry for its
 * geometry and the displayed entry for its way down.
 * Parameter context: The action's context.
 * Parameter action: The law's name, for the refusal.
 * Parameter over: What the stance off the feet stands over.
 * Parameter stood: The stance a standing entry stands in.
 * Returns: The start.
 * `base` for a base the law has no way down from
 * (`standing`).
 */
export function prepareFloorEntryReference(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "entry">,
  action: string,
  over: "hips" | "feet",
  stood: () => IAutoMovieMotionHumanPosture,
): IFloorEntryStart {
  if (isStanding(context, action))
    return { standing: stood(), entered: null };
  const entered: IAutoMovieMotionHumanPosture = readFloorEntryPosture(context);
  return { standing: referenceFrom(context, over, entered), entered };
}
