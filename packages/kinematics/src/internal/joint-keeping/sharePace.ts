import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagingPace,
} from "@automovie/interface";

/**
 * Give one coordinate its part of the limits that a fastest pace states for a whole share.
 *
 * Where the comfort of the rig divides the share, every coordinate gets an equal part.
 */
export function sharePace(
  pace: IPace,
  { coordinates, shares }: IAutoMovieResolvedCoordinateUse,
  coordinate: number,
): IPace {
  if (pace.type !== "fastest" || coordinates.length === 1) return pace;
  const share: number = shares?.[coordinates.indexOf(coordinate)] ??
    1 / coordinates.length;
  const { speed, acceleration, braking, jerk } = pace;
  return {
    type: "fastest",
    ...(speed === undefined ? {} : { speed: share * speed }),
    ...(acceleration === undefined ? {} : { acceleration: share * acceleration }),
    ...(braking === undefined ? {} : { braking: share * braking }),
    ...(jerk === undefined ? {} : { jerk: share * jerk }),
  };
}

type IPace = AutoMovieResolvedNumbers<IAutoMovieStagingPace>;
