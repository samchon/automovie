import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IGearTie } from "./IGearTie";

/**
 * Find the least share of their strength with which coordinates bear known loads together, when
 * couplings pass a part of each load on to the others.
 *
 * What a coupling passes on does no work. A coordinate that is not among the strengths takes whatever
 * comes to it, because something else holds it.
 *
 * @param loads What each coordinate of the body has to give, newtons or newton metres.
 * @returns `Infinity` when no share bears them.
 */
export function shareTied(
  loads: Float64Array,
  strengths: readonly ICoordinateStrength[],
  ties: readonly IGearTie[],
): number {
  const size: number = Math.max(
    0,
    ...strengths.map(({ coordinate }) => Math.abs(loads[coordinate]!)),
  );
  if (size === 0) return 0;
  // reachTied includes the whole connected group. If the independent rows span it,
  // no coordinate can move, and the ties alone bear every load.
  const group: ReadonlySet<number> = new Set(strengths.map(({ coordinate }) => coordinate));
  const active: readonly IGearTie[] = ties.filter(({ coordinates }) =>
    coordinates.some((coordinate) => group.has(coordinate)),
  );
  if (active.length === group.size) return 0;
  const rows: IAutoMovieQuadraticRow[] = [
    { indices: [0], weights: [1], lower: 0, upper: null },
  ];
  for (const { coordinate, raising, lowering } of strengths) {
    const passed: readonly (readonly [index: number, factor: number])[] = active.flatMap(
      ({ coordinates, factors }, tie) =>
        coordinates.flatMap((one, term) => (one === coordinate
          ? [[1 + tie, factors[term]!] as const]
          : [])),
    );
    const indices: number[] = [0, ...passed.map(([index]) => index)];
    const load: number = loads[coordinate]! / size;
    rows.push(
      {
        indices,
        weights: [-raising / size, ...passed.map(([, factor]) => -factor)],
        lower: null,
        upper: -load,
      },
      {
        indices,
        weights: [-lowering / size, ...passed.map(([, factor]) => factor)],
        lower: null,
        upper: load,
      },
    );
  }
  const count: number = 1 + active.length;
  const { primal, status } = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: Array.from({ length: count }, (_, index) => (index === 0 ? 2 : 0)),
    linear: new Array<number>(count).fill(0),
    rows,
  });
  return status === 1 ? Math.max(0, primal[0]!) : Infinity;
}
