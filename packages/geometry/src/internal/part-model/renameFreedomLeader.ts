import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigFreedom,
} from "@automovie/interface";

/**
 * Give the coordinate that narrows a range another name.
 *
 * @param rename The new coordinate, or null to leave the narrowing out. The whole range
 *   encloses every narrower one, so it then holds alone.
 */
export function renameFreedomLeader<Freedom extends Partial<IAutoMovieRigFreedom>>(
  freedom: Freedom,
  rename: (coordinate: IAutoMovieRigCoordinate) => IAutoMovieRigCoordinate | null,
): Freedom {
  if (freedom.rangeBy === undefined) return freedom;
  const coordinate: IAutoMovieRigCoordinate | null = rename(freedom.rangeBy.coordinate);
  if (coordinate !== null)
    return { ...freedom, rangeBy: { ...freedom.rangeBy, coordinate } };
  const whole: Freedom = { ...freedom };
  Reflect.deleteProperty(whole, "rangeBy");
  return whole;
}
