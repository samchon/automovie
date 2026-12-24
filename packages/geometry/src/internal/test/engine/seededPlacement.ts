import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { ISeededPlacement } from "./ISeededPlacement";
import { randomUnitQuaternion } from "./randomUnitQuaternion";

/**
 * Draw a placement: a uniform random turn and a move of up to 100 m, at the
 * given size. The turn is a matrix written out here, so it shares nothing with
 * the rotations of the package.
 *
 * @param upright Turn about +Y alone, for a question that is asked in plan.
 */
export function seededPlacement(
  rng: () => number,
  factor: number,
  upright: boolean = false,
): ISeededPlacement {
  const drawn: IAutoMovieQuaternion = randomUnitQuaternion(rng);
  const half: number = Math.PI * rng();
  const { x, y, z, w }: IAutoMovieQuaternion = upright
    ? { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) }
    : drawn;
  // A cube of half this side stands inside the sphere of 100 m.
  const side: number = 100 / Math.sqrt(3);
  const along = (): number => side * (2 * rng() - 1);
  const move: IAutoMovieVector3 = { x: along(), y: along(), z: along() };
  const turn = (p: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: (1 - 2 * (y * y + z * z)) * p.x + 2 * (x * y - w * z) * p.y + 2 * (x * z + w * y) * p.z,
    y: 2 * (x * y + w * z) * p.x + (1 - 2 * (x * x + z * z)) * p.y + 2 * (y * z - w * x) * p.z,
    z: 2 * (x * z - w * y) * p.x + 2 * (y * z + w * x) * p.y + (1 - 2 * (x * x + y * y)) * p.z,
  });
  return {
    factor,
    reach: Math.max(Math.abs(move.x), Math.abs(move.y), Math.abs(move.z)),
    turn,
    place: (point: IAutoMovieVector3): IAutoMovieVector3 => {
      const turned: IAutoMovieVector3 = turn(point);
      return {
        x: factor * turned.x + move.x,
        y: factor * turned.y + move.y,
        z: factor * turned.z + move.z,
      };
    },
  };
}
