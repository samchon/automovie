import type { IAutoMovieRandom, IAutoMovieVector2 } from "@automovie/interface";

import { POISSON_POINT_BYTES } from "../poisson-disk/POISSON_POINT_BYTES";
import { countPointsApart } from "../poisson-disk/countPointsApart";
import { growPoissonDisk } from "../poisson-disk/growPoissonDisk";
import { PROGRAM_HEAP_BYTES } from "../program-memory/PROGRAM_HEAP_BYTES";

/**
 * Fill a rectangle with random points that keep a least distance.
 *
 * @param width Size along `x`, above zero.
 * @param depth Size along `y`, above zero.
 * @param distance Least distance between two points, above zero.
 * @param random The stream, read from its start.
 * @returns The points from the rectangle's least corner, in the order found.
 * @throws {RangeError} If a program cannot hold as many points.
 */
export function samplePoissonDisk(
  width: number,
  depth: number,
  distance: number,
  random: IAutoMovieRandom,
): IAutoMovieVector2[] {
  const most: number = countPointsApart(width, depth, distance);
  if (most * POISSON_POINT_BYTES > PROGRAM_HEAP_BYTES)
    throw new RangeError(
      `A spacing of ${distance} m leaves up to ${most} places, which take ${most * POISSON_POINT_BYTES} bytes of the ${PROGRAM_HEAP_BYTES} that a program holds`,
    );
  let drawn: number = 0;
  const draw = (): number => random.float(drawn++);
  const points: IAutoMovieVector2[] = [
    { x: draw() * width, y: draw() * depth },
  ];
  growPoissonDisk({
    min: { x: 0, y: 0 },
    max: { x: width, y: depth },
    distance,
    points,
    draw,
  });
  return points;
}
