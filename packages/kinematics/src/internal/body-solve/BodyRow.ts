import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryJointRomOperations as Rom,
} from "@automovie/geometry";

/**
 * How much of a row's scale one metre and one degree are.
 *
 * The descent holds a row within a hundredth of its scale. A place is thus held
 * within a hundredth of the film's refinement, and an angle within a quarter of
 * the tolerance that joint ranges are judged at, so that an attitude and a range
 * met together stay inside it.
 */
export const BodyRow = {
  metre: 1 / Film.FILM_REFINEMENT,
  degree: 1 / (25 * Rom.ROM_TOLERANCE),
} as const;
