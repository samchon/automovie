import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/** The numbers that a name in a rig stands for with the part of each, or `null` when it stands for none. */
export function findRigCoordinates(
  rig: IAutoMovieResolvedRig,
  { of, axis }: IAutoMovieRigCoordinate,
): { readonly coordinates: readonly number[]; readonly shares: readonly number[] | null } | null {
  const share: number = rig.rig.shares?.findIndex(({ id }) => id === of) ?? -1;
  if (share >= 0) {
    const { coordinates, shares } = rig.shares[share]!;
    return axis === undefined
      ? { coordinates: [...coordinates], shares: shares && [...shares] }
      : null;
  }
  const own: readonly number[] = rig.coordinates.flatMap(
    (one, index) => (one.of === of ? [index] : []),
  );
  const named: readonly number[] = axis === undefined
    ? own
    : own.filter((index) => rig.coordinates[index]!.axis === axis);
  return named.length === 1 ? { coordinates: named, shares: [1] } : null;
}
