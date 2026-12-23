import type { IAutoMovieVector2, IAutoMovieRandom } from "@automovie/interface";

import { growPoissonDisk } from "../poisson-disk/growPoissonDisk";

/**
 * Fill a rectangle with random points that keep a least distance.
 *
 * @param width Size along `x`, above zero.
 * @param depth Size along `y`, above zero.
 * @param distance Least distance between two points, above zero.
 * @param random The stream, read from its start.
 * @returns The points from the rectangle's least corner, in the order found.
 */
export function samplePoissonDisk(
  width: number,
  depth: number,
  distance: number,
  random: IAutoMovieRandom,
): IAutoMovieVector2[] {
  let drawn: number = 0;
  const draw = (): number => random.float(drawn++);
  const points: IAutoMovieVector2[] = [{ x: draw() * width, y: draw() * depth }];
  growPoissonDisk({ min: { x: 0, y: 0 }, max: { x: width, y: depth }, distance, points, draw });
  return points;
}
