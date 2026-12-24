import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

import type { IClosedMass } from "./IClosedMass";
import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";

/**
 * Write a piece of constant height as the line of its press point and two exponentials.
 *
 * With `w^2 = carry / arm` it is `x = P + k4 exp(w u) + k5 exp(-w u)`, where the line
 * `P = (press e - aside) / carry` is the place at which nothing would accelerate the mass.
 *
 * @param begin Place and speed along x and place and speed along z at its begin.
 * @param from Seconds since that begin at which the numbers start.
 * @reference ihmc-open-robotics-software `4d2cfccb1e`, Apache-2.0,
 *   `dynamicPlanning/comPlanning/CenterOfMassDynamicsTools.java:102-160`. The method alone, no code.
 */
export function closeMassPiece(
  { pieces, presses }: Pick<IMassLevel, "pieces" | "presses">,
  index: number,
  begin: readonly number[],
  from: number,
): IClosedMass {
  const { length, mass, height, carry, press, arm, aside, outer }: IMassPiece = pieces[index]!;
  const own = presses[index]!;
  const rate: number = Math.sqrt(carry[0]! / arm[0]!);
  const grown: number = Math3.exp(rate * from);
  const level = (["x", "z"] as const).map((axis, number) => {
    const [a, b]: readonly [number, number] = [own[0][number]!, own[1][number]!];
    const line: number = (press[0]! * a - aside[axis][0]!) / carry[0]!;
    const slope: number = (press[0]! * (b - a)) / (carry[0]! * length);
    const [away, fast]: readonly [number, number] = [
      begin[2 * number]! - line,
      (begin[2 * number + 1]! - slope) / rate,
    ];
    const [up, down]: readonly [number, number] = [
      ((away + fast) / 2) * grown,
      (away - fast) / (2 * grown),
    ];
    const drive: number = mass * rate * rate;
    return {
      place: [line + slope * from, slope, 0, 0, up, down],
      force: [-outer[axis][0]!, 0, 0, 0, drive * up, drive * down],
    };
  });
  const [x, z] = [level[0]!, level[1]!];
  return {
    rate,
    place: { x: x.place, y: [height[0]!, 0, 0, 0, 0, 0], z: z.place },
    force: { x: x.force, y: [press[0]!, 0, 0, 0, 0, 0], z: z.force },
  };
}
