import { AutoMovieGeometryLoftViewSource } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadDomeHostLocate } from "./humanHeadDomeHostLocate";

/**
 * Locate a supplied placement point in the original source's parallel planes.
 *
 * @param parent Identical original parent source.
 * @param point World placement point, calibration mm, which may lie off the
 *   parent surface.
 * @returns Complete parent-plane datum in its own physical source station
 *   clock.
 */
export function humanHeadDomeHostAttachment(
  parent: IAutoMovieViewPart,
  point: AutoMovieVector3Tuple,
): IAutoMovieHumanHeadDomeHost.IHost {
  const admitted: IAutoMovieLoftViewSource.IResult | null =
    AutoMovieGeometryLoftViewSource.create(parent);
  if (admitted === null || !admitted.success)
    throw new Error(
      `Dome parent ${parent.name} has no admitted original direct field`,
    );
  return humanHeadDomeHostLocate(parent, admitted.value, point);
}
