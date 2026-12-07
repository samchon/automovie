import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { KNEEL_BALANCE } from "./KNEEL_BALANCE";
import { KNEEL_INTERRUPTS } from "./KNEEL_INTERRUPTS";

/**
 * Lower onto the requested knee support, hold, and rise if requested.
 */
export function everydayKneel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...AutoMovieMotionHumanBase.prepareKneelTransition(context, context.params),
    parts: [],
    interrupts: KNEEL_INTERRUPTS,
    balance: KNEEL_BALANCE,
  });
}
