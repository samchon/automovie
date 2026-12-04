import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareLieDownFootPins } from "./prepareLieDownFootPins";

export namespace lieDownPins {
  /*
   * The feet's pins of a standing entry's first phase (`prepareLieDownFootPins`),
   * between the stand's feet and the feet where that phase ends.
   *
   * Part of `lieDown.plan`, which prepares it once per plan.
   * Parameter prepared: What the plan prepared for it.
   * Returns: The plan's `plants`.
   */
  export function prepare(prepared: ILieDownPinsPrepared): LieDownPinsPins {
    return prepareLieDownFootPins(
      prepared.body,
      prepared.standing,
      prepared.landing,
    );
  }

  /*
   * The `plants` of `lieDown.plan`, built from what that plan prepared.
   */

  /*
   * The pivot writer for the standing route.
   */
  export type LieDownPinsPins = ReturnType<typeof prepareLieDownFootPins>;

  /*
   * What `lieDown.plan` prepared for its `plants`.
   */
  export interface ILieDownPinsPrepared {
    /*
     * The `body` `lieDown.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The stand's feet.
     */
    standing: IAutoMovieResolvedBones;

    /*
     * The feet where the first phase ends.
     */
    landing: IAutoMovieResolvedBones;
  }
}
