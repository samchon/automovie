import type { IAutoMovieRandom } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { createRandom } from "../counter-random/createRandom";
import { GRADIENT_NOISE_2_BOUND } from "./GRADIENT_NOISE_2_BOUND";
import type { INoiseCorners2 } from "./INoiseCorners2";

/**
 * Prepare the unit gradients at the four corners of a lattice cell.
 *
 * The reader keeps the cell read last. Neighbouring points mostly share a cell,
 * and drawing its four gradients is most of the work.
 */
export function prepareNoiseCorners2(
  seed: string,
): (i: number, j: number) => INoiseCorners2 {
  const random: IAutoMovieRandom = createRandom(seed);
  const radix: number = 2 * GRADIENT_NOISE_2_BOUND + 2;

  // The unit gradient of corner (i, j); its angle is the corner's first 32-bit
  // word.
  function gradient(i: number, j: number): readonly [number, number] {
    const angle: number =
      (random.uint32(
        (i + GRADIENT_NOISE_2_BOUND) * radix + (j + GRADIENT_NOISE_2_BOUND),
      ) /
        4294967296) *
      2 *
      Math.PI;
    return [cosBinary64(angle), sinBinary64(angle)];
  }
  let last: INoiseCorners2 | null = null;
  return (i: number, j: number): INoiseCorners2 => {
    if (last !== null && last.i === i && last.j === j) return last;
    const [x00, y00] = gradient(i, j);
    const [x10, y10] = gradient(i + 1, j);
    const [x01, y01] = gradient(i, j + 1);
    const [x11, y11] = gradient(i + 1, j + 1);
    last = { i, j, x00, y00, x10, y10, x01, y01, x11, y11 };
    return last;
  };
}
