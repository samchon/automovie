import type {
  IAutoMovieMotionEquine,
  IAutoMovieMotionLegged,
  IAutoMovieMotionMovementLeggedPose,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";

/**
 * State an act between two square stands.
 *
 * @param props The horse and the act's phases; what else they hold is dropped.
 * @param keys The postures from the end of the entry to the start of the exit,
 *   each with its share of the hold instead of a time.
 * @param gather The posture halfway through the entry; none when absent.
 * @param end What the last stand holds besides its posture.
 * @returns The keyed postures.
 */
export function declareEquineAct(
  props: IAutoMovieMotionEquine.IPhases,
  keys: readonly (Omit<IAutoMovieMotionLegged.IPoseKey, "time"> & {
    share: number;
  })[],
  gather?: Omit<IAutoMovieMotionLegged.IPoseKey, "time">,
  end?: Pick<IAutoMovieMotionLegged.IPoseKey, "reaches">,
): IAutoMovieMotionMovementLeggedPose {
  return AutoMovieMotionCompiler.leggedPose(props, { type: "keyed", keys, gather, end });
}
