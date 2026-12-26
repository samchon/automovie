import type { IAutoMovieResolvedRig } from "@automovie/interface";

import {
  asinBinary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { IRigFollow } from "./IRigFollow";

/**
 * Place of a slide that a crank drives through a rod, less its farthest one.
 *
 * With the crank at the angle `t` from the line of the slide, the end of the rod lies at
 * `crank cos t + sqrt(rod² - (crank sin t - offset)²)`. It is farthest where crank and rod lie
 * in one line, at `sin t = offset / (crank + rod)`, and there the leader has the value `dead`.
 * The rod is longer than crank and offset together, so the root never vanishes.
 *
 * @reference Norton (2020), "Design of Machinery", 6th ed., §§4.6–4.7 (offset
 *   slider-crank loop-closure position and analytic velocity derivative).
 */
export function followRod(
  { leader, crank, rod, offset, dead }: IAutoMovieResolvedRig.IRod,
  value: number,
): IRigFollow {
  const whole: number = crank + rod;
  const turn: number = asinBinary64(offset / whole) + (value - dead) * DEG2RAD;
  const [sine, cosine]: readonly [number, number] = [
    sinBinary64(turn),
    cosBinary64(turn),
  ];
  const beside: number = crank * sine - offset;
  const along: number = Math.sqrt((rod - beside) * (rod + beside));
  const slope: number = -crank * (sine + (beside * cosine) / along) * DEG2RAD;
  return {
    value: crank * cosine + along - Math.sqrt((whole - offset) * (whole + offset)),
    slopes: [{ leader, falling: slope, growing: slope }],
  };
}
