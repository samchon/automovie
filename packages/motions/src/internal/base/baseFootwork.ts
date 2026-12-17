import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { prepareMotionDemand } from "../motion-compiler/demand/prepareMotionDemand";
import { prepareHumanFootwork } from "../prepared-tracks/prepareHumanFootwork";

/**
 * Step the feet onto declared footfalls, in place or along a short trajectory.
 *
 * A hand that holds a prop at the entry keeps it: the base leaves that arm and
 * hand to the custody that holds them, as `Base.stand` does.
 */
export function baseFootwork<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IFootwork<Instant>,
): ReturnType<typeof prepareHumanFootwork<Instant>> {
  const demand: ReturnType<typeof prepareMotionDemand> = prepareMotionDemand();
  try {
    return prepareHumanFootwork(
      context,
      props,
      AutoMovieMotionHumanBase.entered(context, props),
      demand,
    );
  } finally {
    demand.close();
  }
}
