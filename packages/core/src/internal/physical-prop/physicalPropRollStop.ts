import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 as Vector } from "../../math/algebra/AutoMovieCoreVector3";

/** Time at which Coulomb drag brings the driver to zero without reversal. */
export function physicalPropRollStop(
  velocity: IAutoMovieVector3,
  pull: IAutoMovieVector3,
  brake: number,
): number {
  const drive: number = Vector.length(pull);
  const speed: number = Vector.length(velocity);
  if (brake < drive) return Infinity;
  if (speed === 0) return 0;
  if (brake === 0) return Infinity;
  const alignment: number = Vector.dot(pull, velocity);
  if (Vector.length(Vector.cross(pull, velocity)) === 0) {
    const deceleration: number = brake + (alignment < 0 ? drive : -drive);
    return speed / deceleration;
  }
  if (brake === drive) return Infinity;
  // Aghamohammadi and Aghamohammadi, arXiv:1106.2247v1, Eq. (20).
  return (speed + alignment / brake) / ((brake - drive) * (1 + drive / brake));
}
