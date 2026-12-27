import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { scaled } from "../authored-measures/scaled";

/**
 * A place to sit, whose origin is the middle of its front edge.
 *
 * @param at The middle of the front edge of its top.
 * @param depth From the front edge to the back, metres.
 */
export function declareRidingSeat(
  at: IStandingBodies.Point,
  width: IStandingBodies.Measure,
  depth: IStandingBodies.Measure,
  turn: IStandingBodies.Turn = PART_FRAMES.IDENTITY,
): IStandingBodies.ISite {
  return {
    at,
    turn,
    surface: {
      type: "rectangle",
      width,
      depth,
      frame: {
        position: { x: 0, y: 0, z: scaled(-0.5, depth) },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}
