import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Factor each ordered set of resolved places once on this face. Places are
 * shared by reference within this preparation. The radial basis and its
 * reach stay fixed, while the right hand sides belong to each motion.
 */
export function prepareHumanFaceSystems(
  basis: (a: Centre, row: number, b: Centre) => number,
): (centres: readonly Centre[]) => Solve {
  const systems = new Map<Centre | undefined, { readonly order: readonly Centre[]; readonly solve: Solve }[]>();
  return (centres) => {
    const first = centres[0];
    const matches = systems.get(first);
    const shared = matches?.find(({ order }) => order.length === centres.length &&
      order.every((centre, i) => centre === centres[i]));
    if (shared) return shared.solve;
    const solve = AutoMovieGeometryMath.prepareLinearSystem(
      centres.map((a) => centres.map((b) => basis(a, 0, b))),
    )!;
    const system = { order: centres, solve };
    if (matches) matches.push(system);
    else systems.set(first, [system]);
    return solve;
  };
}
type Centre = readonly [number, number, number, number];

type Solve = (right: readonly number[]) => number[];
