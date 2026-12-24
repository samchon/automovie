import type { IAutoMovieResolvedRig } from "@automovie/interface";

import {
  asinBinary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import type { IRigFollow } from "./IRigFollow";

const RADIAN: number = Math.PI / 180;

/**
 * Place of a slide that a crank drives through a rod, less its farthest one.
 *
 * With the crank at the angle `t` from the line of the slide, the end of the rod lies at
 * `crank cos t + sqrt(rod² - (crank sin t - offset)²)`. It is farthest where crank and rod lie
 * in one line, at `sin t = offset / (crank + rod)`, and there the leader has the value `dead`.
 * The rod is longer than crank and offset together, so the root never vanishes.
 */
export function followRod(
  { leader, crank, rod, offset, dead }: IAutoMovieResolvedRig.IRod,
  value: number,
): IRigFollow {
  const whole: number = crank + rod;
  const turn: number = asinBinary64(offset / whole) + (value - dead) * RADIAN;
  const [sine, cosine]: readonly [number, number] = [
    sinBinary64(turn),
    cosBinary64(turn),
  ];
  const beside: number = crank * sine - offset;
  const along: number = Math.sqrt((rod - beside) * (rod + beside));
  const slope: number = -crank * (sine + (beside * cosine) / along) * RADIAN;
  return {
    value: crank * cosine + along - Math.sqrt((whole - offset) * (whole + offset)),
    slopes: [{ leader, falling: slope, growing: slope }],
  };
}
