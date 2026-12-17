import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStep,
} from "@automovie/interface";

import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import type { IHumanWalkWindow } from "../../step/IHumanWalkWindow";
import { prepareLocomotion } from "../../step/prepareLocomotion";
import type { IMotionLocomotion } from "./IMotionLocomotion";

/**
 * Split a route fit from its clock-dependent placement. The clock can depend
 * on a partner's response or on a transported object's stopping interval.
 * A short route remains placeable but cannot discard the original refusal.
 */
export function compileMotionLocomotion(): (
  context: IAutoMovieMotionHumanActionContext,
  route: IAutoMovieMotionHumanStep.IMeasureLocomote,
  opening?: number,
) => IMotionLocomotion {
  return (
    context: IAutoMovieMotionHumanActionContext,
    route: IAutoMovieMotionHumanStep.IMeasureLocomote,
    opening?: number,
  ): IMotionLocomotion => {
    const walk: IMotionLocomotion["walk"] = prepareLocomotion(
      context,
      route,
      opening,
    );
    return { walk, place };

    function place<Instant extends string>(
      props: IHumanWalkWindow<Instant>,
    ): ReturnType<IAutoMovieMotionHumanStep.IPreparedLocomotion["place"]> {
      if (walk.value === null) return noHumanMotionValue(walk);
      const fit: ReturnType<IAutoMovieMotionHumanStep.IPreparedLocomotion["place"]> = walk.value.place(
        props,
      );
      if (walk.success) return fit;
      return {
        ...fit,
        success: false,
        errors: fit.success ? walk.errors : [...walk.errors, ...fit.errors],
      };
    }
  };
}
