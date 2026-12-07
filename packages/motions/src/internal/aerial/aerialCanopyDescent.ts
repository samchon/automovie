import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAerial } from "../../airborne/AutoMovieMotionHumanAerial";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";

/**
 * Stage free-fall, canopy inflation and descent to the touchdown instant.
 */
export function aerialCanopyDescent(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ICanopyDescent>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["airborne"]);
  const { canopy, keys }: AutoMovieMotionHumanAerial.ICanopyDescent = context.params;
  const { measure, inflatedDuration, place }: IAutoMovieMotionHumanFlight.IPreparedFall =
    AutoMovieMotionHumanFlight.prepareFall(context, context.params);
  const phases: IAutoMovieMotionHumanPhases<AutoMovieMotionHumanAerial.CanopyInstant | "freeFall"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "freeFall", length: measure.open, fixed: true, event: false },
        {
          name: "deploy",
          length: canopy.inflation,
          fixed: true,
          event: false,
        },
        {
          name: "full",
          length: inflatedDuration,
          fixed: true,
          event: false,
        },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: place({
      phases,
      open: "deploy",
      end: "end",
      keys,
    }),
    parts: [],
    decisive: "touchdown",
  });
}
