import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";


/**
 * Horizontal frame at a world height in millimetres.
 *
 * It is the default of an unframed layer.
 */
export function horizontal(y: number): IAutoMovieLoftSectionFrame {
  return { origin: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1] };
}
