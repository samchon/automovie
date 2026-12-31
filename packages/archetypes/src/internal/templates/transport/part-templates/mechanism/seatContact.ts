import { scaled } from "../../authored-measures/scaled";
import { PART_FRAMES } from "../PART_FRAMES";
import type { IPartContact } from "./IPartContact";
import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import type { PartTurn } from "./PartTurn";

/**
 * A place to sit, whose surface reaches the whole depth behind the middle of its front edge.
 *
 * @param size Its width across and its depth from front to back, metres.
 * @param at The middle of the top front edge.
 * @param turn Turns `+Z` toward the front. Absent, it faces the front of the model.
 */
export function seatContact(
  size: readonly [width: PartMeasure, depth: PartMeasure],
  at: PartPoint,
  turn: PartTurn = PART_FRAMES.IDENTITY,
): IPartContact {
  const [width, depth] = size;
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
    width,
    depth,
  };
}
