import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";

/**
 * The long upper edge of a pad on its `+X` side, which a body leans on from outside.
 *
 * @param at Its middle.
 * @param length Along `Z`, metres.
 */
export function sideEdge(
  at: IStandingBodies.Point,
  length: IStandingBodies.Measure,
): IStandingBodies.ISite {
  return {
    at,
    turn: PART_FRAMES.Y_TO_POS_X,
    surface: { type: "span", length },
  };
}
