import type { AutoMovieHumanSex } from "@automovie/interface";

import { HAND_DIGIT_JOINTS } from "../../hand-anthropometry/HAND_DIGIT_JOINTS";
import { HUMAN_MEASURE_TABLE } from "../../measure-estimate/HUMAN_MEASURE_TABLE";

/** Four finger widths in millimetres, in order from index to little finger. */
export function humanKnuckleWidths(sex: AutoMovieHumanSex, breadth: number): number[] {
  const scale = breadth / HUMAN_MEASURE_TABLE[sex].handBreadth[0]!;
  return HAND_DIGIT_JOINTS[sex === "female" ? 0 : 1].slice(1)
    .map(([, middle]) => scale * middle.breadth);
}

export namespace humanKnuckleWidths {
  /**
   * Recover the breadth across the straightened hand from the separation
   * of the outer joint centres. The two half widths close the named span.
   * The arch raises both ends equally, so their separation square to the
   * middle metacarpal has no contribution from the arch.
   */
  export function breadth(sex: AutoMovieHumanSex, span: number): number {
    const fingers = HAND_DIGIT_JOINTS[sex === "female" ? 0 : 1];
    const edges = (fingers[1]![1].breadth + fingers[4]![1].breadth) / 2;
    return span / (1 - edges / HUMAN_MEASURE_TABLE[sex].handBreadth[0]!);
  }
}
