import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/** Name each requested coordinate once per fit, using the admitted joint's axis count. */
export function nameRigCoordinate(
  rig: IAutoMovieResolvedRig,
): (coordinate: number) => IAutoMovieRigCoordinate {
  const names: IAutoMovieRigCoordinate[] = [];
  return (coordinate) => {
    const known = names[coordinate];
    if (known) return known;
    const { of, axis, link }: IAutoMovieResolvedCoordinate = rig.coordinates[coordinate]!;
    const name = axis === null || rig.links[link]!.count === 1 ? { of } : { of, axis };
    names[coordinate] = name;
    return name;
  };
}
