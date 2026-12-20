import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IClohessyWiltshire } from "./IClohessyWiltshire";

/** Carry the starting state through the position blocks of the transition. */
export function prepareCoastPosition(
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
): (step: IClohessyWiltshire) => IAutoMovieVector3 {
  const { x: normal, y: radial, z: along }: IAutoMovieVector3 = position;
  const {
    x: normalRate,
    y: radialRate,
    z: alongRate,
  }: IAutoMovieVector3 = velocity;
  const radialDeficit: number = 3 * radial;
  return (step: IClohessyWiltshire): IAutoMovieVector3 => ({
    x: normal * step.cosine + normalRate * step.sine,
    y:
      radial +
      radialDeficit * step.deficit +
      radialRate * step.sine +
      alongRate * step.coupling,
    z:
      along +
      radial * step.drift -
      radialRate * step.coupling +
      alongRate * step.ahead,
  });
}
