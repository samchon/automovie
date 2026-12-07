import type { AutoMovieHumanSide } from "@automovie/interface";

import type {
  ILieDownRollSidePrepared,
} from "./lie-down-roll-side/ILieDownRollSidePrepared";

/**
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
