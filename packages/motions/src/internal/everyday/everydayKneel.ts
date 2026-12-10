import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKneel,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { UPPER_BODY_YIELDS } from "../entry-support/UPPER_BODY_YIELDS";
import { KNEEL_BALANCE } from "./KNEEL_BALANCE";
import { KNEEL_INTERRUPTS } from "./KNEEL_INTERRUPTS";

/**
 * Lower onto the requested knee support, hold, and rise if requested.
 */
export function everydayKneel(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKneel.IParams>,
): IAutoMovieMotionHumanPrepared {
  const kneel: ReturnType<typeof AutoMovieMotionHumanBase.prepareKneelTransition> =
    AutoMovieMotionHumanBase.prepareKneelTransition(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    ...kneel,
    parts: [],
    yields: UPPER_BODY_YIELDS,
    interrupts: KNEEL_INTERRUPTS,
    balance: KNEEL_BALANCE,
  });
}
