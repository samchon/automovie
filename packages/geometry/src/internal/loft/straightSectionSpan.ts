import type { IAutoMoviePhysicalYInterval } from "@automovie/interface";

import type { ISectionPlace } from "./ISectionPlace";
import type { ISectionSpan } from "./ISectionSpan";

/**
 * Place the sections of a loft without frames: each lies level at its own
 * station, with its first coordinate along X and its second along Z.
 */
export function straightSectionSpan(
  interval: IAutoMoviePhysicalYInterval,
): ISectionSpan {
  const { lowerY, upperY }: IAutoMoviePhysicalYInterval = interval;
  const place = (phase: number): ISectionPlace => {
    let y: number =
      phase === 0
        ? lowerY
        : phase === 1
          ? upperY
          : lowerY + phase * (upperY - lowerY);
    // Overflow of this code's own span difference selects the convex form;
    // this never judges an input.
    if (y === Infinity) y = lowerY * (1 - phase) + upperY * phase;
    return { origin: [0, y, 0], u: [1, 0, 0], v: [0, 0, 1] };
  };
  return {
    controls: [place(0), place(1 / 3), place(2 / 3), place(1)],
    place,
    rate: (): ISectionPlace => ({
      origin: [0, upperY - lowerY, 0],
      u: [0, 0, 0],
      v: [0, 0, 0],
    }),
    stretch: 1,
    bend: { origin: 0, turn: 0, turning: 0 },
  };
}
