import type { IAutoMovieFilmOptics } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { powBinary64 } from "../binary64/binary64Operations/powBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { filmGlareLevels } from "./filmGlareLevels";

/**
 * The blurs of each glare kernel at its pyramid level on a frame `height` pixels
 * tall, in kernel order: each along one line, with a step from tap to tap in
 * level pixels (`x` to the right, `y` upwards) and a deviation in steps.
 *
 * A Gaussian is the product of one along its streak and one across it, or of any
 * two square to each other where it is round.
 *
 * Going down the pyramid and back up blurs too. With `n = 4^level`, the box of
 * width `2^level` adds a variance of `(n - 1) / 12` full-resolution square
 * pixels, and the bilinear read back up adds a tent of variance `n / 6`. Both
 * are subtracted, so the composite keeps the deviation to second moment. At
 * level zero nothing is subtracted.
 */
export function filmGlareBlurs(
  height: number,
  kernels: readonly IAutoMovieFilmOptics.IGlareKernel[],
): { x: number; y: number; deviation: number }[][] {
  const levels: number[] = filmGlareLevels(height, kernels);
  return kernels.map(({ deviation, streak }, index: number) => {
    const area: number = powBinary64(4, levels[index]!);
    function reduced(own: number): number {
      const pixels: number = own * height;
      return area === 1
        ? pixels
        : Math.sqrt(
            (pixels * pixels - (area - 1) / 12 - area / 6) / area,
          );
    }
    const across: number = reduced(deviation);
    if (streak === undefined)
      return [...alongLine(1, 0, across), ...alongLine(0, 1, across)];
    const turn: number = (streak.turn * Math.PI) / 180;
    const x: number = cosBinary64(turn);
    const y: number = sinBinary64(turn);
    return [
      ...alongLine(x, y, reduced(streak.deviation)),
      ...alongLine(-y, x, across),
    ];
  });
}

/**
 * Blur along one line by a deviation in level pixels, in as few passes as keep
 * four steps of deviation each. The step of a pass is the deviation of the one
 * before it, so its taps fall on a picture that is smooth from one to the next:
 * Holschneider et al. 1989, the "algorithme a trous".
 */
function alongLine(
  x: number,
  y: number,
  deviation: number,
): { x: number; y: number; deviation: number }[] {
  // A level leaves a kernel between two and four pixels, which one pass blurs.
  const most: number = 4;
  let passes: number = 1;
  let variance: number = most * most;
  while (variance < deviation * deviation)
    variance += powBinary64(most, 2 * ++passes);
  const share: number = deviation / Math.sqrt(variance);
  return Array.from({ length: passes }, (_: unknown, index: number) => {
    const step: number = index === 0 ? 1 : share * powBinary64(most, index);
    return {
      x: x * step,
      y: y * step,
      deviation: (share * powBinary64(most, index + 1)) / step,
    };
  });
}
