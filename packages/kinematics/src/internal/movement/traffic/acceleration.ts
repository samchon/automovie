import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type { IAutoMovieMotionSpacingDriven as Traffic } from "@automovie/interface";

import type { ICar } from "./ICar";
import type { ILaneCourse } from "./ILaneCourse";
import type { IPosition } from "./IPosition";

/** IDM with the dynamic desired bumper gap, Treiber et al., Eqs. 6-7. */
export function acceleration(
  car: ICar,
  lane: ILaneCourse,
  front: number,
  leader?: IPosition,
): number {
  const { speed, data } = car;
  const driver: Traffic.IDriver = data.driver;
  const free: number = M.pow(speed / (lane.limit * data.haste), 4);
  const closing: number = leader === undefined ? 0 : (
    (driver.gap + Math.max(0, speed * driver.headway + speed * (speed - leader.speed) / data.closing)) /
    Math.max(Tolerance.FILM_REFINEMENT, leader.rear - front)
  ) ** 2;
  return driver.acceleration * (1 - free - closing);
}
