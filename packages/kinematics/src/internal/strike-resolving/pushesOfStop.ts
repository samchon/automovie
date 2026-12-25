import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IStop } from "../joint-keeping/IStop";

/**
 * Write what a body gains where its coordinates stop as pushes on its mass.
 *
 * The turning is given by two opposite pushes, one of them a metre beside the centre and at a right
 * angle to the axis. Together they shift nothing.
 */
export function pushesOfStop(
  { statement, at, impulse, moment }: IStop,
): readonly AutoMovieKinematicsMassMovement.IPush[] {
  const { add, cross, length, normalize, subtract } = AutoMovieGeometryVector3;
  if (length(moment) === 0) return [{ statement, impulse, at }];
  const [x, y, z] = [
    Math.abs(moment.x),
    Math.abs(moment.y),
    Math.abs(moment.z),
  ];
  // The axis of the world that lies farthest from it gives the firmest right angle.
  const least: number = Math.min(x, y, z);
  const axis: IAutoMovieVector3 = {
    x: x === least ? 1 : 0,
    y: x !== least && y === least ? 1 : 0,
    z: x !== least && y !== least ? 1 : 0,
  };
  const beside: IAutoMovieVector3 = normalize(cross(moment, axis));
  const turning: IAutoMovieVector3 = cross(moment, beside);
  return [
    { statement, impulse: subtract(impulse, turning), at },
    { statement, impulse: turning, at: add(at, beside) },
  ];
}
