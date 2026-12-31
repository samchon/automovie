import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";
import { PART_FRAMES } from "./PART_FRAMES";

/**
 * A place to sit, whose origin is the middle of its front edge.
 *
 * @param at The middle of the front edge of its top.
 * @param width Across the sitter, metres.
 * @param depth From the front edge to the back, metres.
 * @param turn Its own axes, `+Y` up and `+Z` ahead of the sitter.
 */
export function frontEdgeSeat(
  at: IStandingBodies.Point,
  width: IStandingBodies.Measure,
  depth: IStandingBodies.Measure,
  turn: IStandingBodies.IPlace["turn"] = PART_FRAMES.IDENTITY,
): IStandingBodies.ISite {
  return {
    at,
    turn,
    surface: {
      type: "rectangle",
      width,
      depth,
      frame: {
        position: { x: 0, y: 0, z: MEASURE.times(-0.5, depth) },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}
