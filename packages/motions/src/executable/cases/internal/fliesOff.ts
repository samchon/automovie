import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMotionFeatureCase } from "../feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../feature/IMotionFeaturePromise";

/**
 * A shot goes off along its line at the stated speed: in the first seconds of its flight
 * it covers what that speed gives. The air may take a fifteenth of the way, the slack
 * that every speed of a gait has, and nothing makes the shot faster.
 *
 * @param shot The prop that flies.
 * @param launch When it is let go.
 * @param along Its line, a unit vector of the world.
 * @param speed Metres a second at which it is let go.
 * @param seconds How long its flight is judged.
 */
export function fliesOff(
  shot: string, launch: IMotionFeatureCase.Instant, along: IAutoMovieVector3, speed: number, seconds: number,
): IMotionFeaturePromise {
  const metres: number = speed * seconds;
  return {
    type: "travel", point: { type: "root", subject: shot }, from: launch, to: { type: "after", of: launch, seconds }, along,
    minimum: metres * 14 / 15, maximum: metres + Tolerance.FILM_SITE,
  };
}
