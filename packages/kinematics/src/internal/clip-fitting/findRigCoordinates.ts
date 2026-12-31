import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigCoordinate,
} from "@automovie/interface";

/** Resolve coordinate names in a pass, preserving share precedence and axis ambiguity. */
export function findRigCoordinates(rig: IAutoMovieResolvedRig) {
  const groups = new Map<string, number[]>();
  for (const [index, { of }] of rig.coordinates.entries()) {
    const group = groups.get(of) ?? [];
    group.push(index);
    groups.set(of, group);
  }
  const shared = new Map(rig.rig.shares?.map(({ id }, index) => [id, index]));
  return ({ of, axis }: IAutoMovieRigCoordinate): {
    readonly coordinates: readonly number[]; readonly shares: readonly number[] | null;
  } | null => {
    const share = shared.get(of);
    if (share !== undefined) {
      const { coordinates, shares } = rig.shares[share]!;
      return axis === undefined ? { coordinates: [...coordinates], shares: shares && [...shares] } : null;
    }
    const own = groups.get(of);
    if (!own) return null;
    const named = axis === undefined ? own : own.filter((index) => rig.coordinates[index]!.axis === axis);
    return named.length === 1 ? { coordinates: named, shares: [1] } : null;
  };
}
