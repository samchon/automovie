import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

/*
 * The side a lateral lie rolls to: left for `lateralLeft`, right for
 * `lateralRight`, none otherwise.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `rollSide`.
 */
export function lieDownRollSide(
  prepared: ILieDownRollSidePrepared,
): AutoMovieHumanSide | undefined {
  const { position }: ILieDownRollSidePrepared = prepared;
  return position === "lateralLeft"
    ? "left"
    : position === "lateralRight"
      ? "right"
      : undefined;
}

/*
 * The `rollSide` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * What `lieDown.plan` prepared for its `rollSide`.
 */
export interface ILieDownRollSidePrepared {
  /*
   * The `position` `lieDown.plan` prepared.
   */
  position: IAutoMovieMotionHumanLieDown.Position;
}
