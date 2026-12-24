import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassPiece } from "./IMassPiece";
import { cutLevelCurve } from "./cutLevelCurve";
import { readPolynomial } from "./readPolynomial";

/** Sum the moments of everything from outside about the centre of mass at a second of a piece. */
export function turnMassForces(
  { phases, turn, set }: Pick<ILevelGroup, "phases" | "turn" | "set">,
  { phase, begin, length }: Pick<IMassPiece, "phase" | "begin" | "length">,
  at: number,
  centre: Vector,
): Vector {
  const span = { begin, end: begin + length };
  const read = ({ x, y, z }: ILevelPolynomials): Vector => ({
    x: readPolynomial(x, at),
    y: readPolynomial(y, at),
    z: readPolynomial(z, at),
  });
  let sum: Vector = { x: 0, y: 0, z: 0 };
  for (const { force, moment, at: place } of phases[phase]!.source.applied) {
    if (place)
      sum =
        V.add(sum, V.cross(V.subtract(read(cutLevelCurve(place, span, turn, set)), centre), read(cutLevelCurve(force, span, turn))));
    if (moment) sum = V.add(sum, read(cutLevelCurve(moment, span, turn)));
  }
  return sum;
}
