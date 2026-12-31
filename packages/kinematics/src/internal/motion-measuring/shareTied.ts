import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IGearTie } from "./IGearTie";
import { leastTransfer } from "./leastTransfer";
import { prepareTransfers } from "./prepareTransfers";

/**
 * Find the least share of their strength with which coordinates bear known loads together, when
 * couplings pass a part of each load on to the others.
 *
 * What a coupling passes on does no work. A coordinate that is not among the strengths takes whatever
 * comes to it, because something else holds it.
 *
 * @param loads What each coordinate of the body has to give, newtons or newton metres.
 * @returns `Infinity` when no share bears them, and `null` when the numbers are too large or too small to tell.
 */
export function shareTied(
  loads: Float64Array,
  strengths: readonly ICoordinateStrength[],
  ties: readonly IGearTie[],
  transfers?: ReturnType<typeof prepareTransfers>,
): number | null {
  let size = 0;
  for (const { coordinate } of strengths)
    size =
    Math.max(size, Math.abs(loads[coordinate]!));
  if (size === 0) return 0;
  // reachTied includes the whole connected group. If the independent rows span it,
  // no coordinate can move, and the ties alone bear every load.
  const group: ReadonlySet<number> = new Set(
    strengths.map(({ coordinate }) => coordinate),
  );
  const active: readonly IGearTie[] = ties.filter(({ coordinates }) =>
    coordinates.some((coordinate) => group.has(coordinate)),
  );
  if (active.length === group.size) return 0;
  if (active.length === 1) return shareOne(loads, strengths, active[0]!, size);
  type Term = readonly [index: number, factor: number];
  const terms = new Map<number, Term[]>();
  for (const [tie, { coordinates, factors }] of active.entries())
    for (const [index, coordinate] of coordinates.entries()) {
      const row = terms.get(coordinate);
      const term: Term = [1 + tie, factors[index]!];
      if (row) row.push(term);
      else terms.set(coordinate, [term]);
    }
  const rows: IAutoMovieQuadraticRow[] = [
    { indices: [0], weights: [1], lower: 0, upper: null },
  ];
  for (const { coordinate, raising, lowering } of strengths) {
    const passed: readonly Term[] = terms.get(coordinate) ?? [];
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
  const earlier = transfers?.read(rows, count);
  if (earlier !== undefined && earlier !== null) return earlier;
  const { primal, status } = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: Array.from({ length: count }, (_, index) => (index === 0 ? 2 : 0)),
    linear: new Array<number>(count).fill(0),
    rows,
  });
  if (status !== 1) return Infinity;
  return (transfers ?? prepareTransfers()).remember(rows, primal) ??
    Math.max(0, primal[0]!);
}

/**
 * Find the same share where one coupling passes loads on.
 *
 * Each coordinate then asks for a share that grows straight with what the coupling passes on, and the greatest
 * of these lines is least where two of them cross. A coordinate that gives nothing itself settles what is passed on.
 */
function shareOne(
  loads: Float64Array,
  strengths: readonly ICoordinateStrength[],
  { coordinates, factors }: IGearTie,
  size: number,
): number | null {
  const lines: (readonly [at: number, slope: number])[] = [[0, 0]];
  const total = new Map<number, number>();
  for (const [index, coordinate] of coordinates.entries())
    total.set(coordinate, (total.get(coordinate) ?? 0) + factors[index]!);
  let [low, high]: [number, number] = [-Infinity, Infinity];
  for (const { coordinate, raising, lowering } of strengths) {
    const load: number = loads[coordinate]! / size;
    const factor: number = total.get(coordinate) ?? 0;
    for (
      const [strength, sign] of
      [
        [raising / size, 1],
        [lowering / size, -1],
      ] as const
    ) {
      const [need, slope]: readonly [number, number] = [
        sign * load,
        -sign * factor,
      ];
      if (strength > 0) lines.push([need / strength, slope / strength]);
      else if (slope > 0) high = Math.min(high, -need / slope);
      else if (slope < 0) low = Math.max(low, -need / slope);
      else if (need > ROUNDING) return Infinity;
    }
  }
  if (low > high + ROUNDING * Math.max(1, Math.abs(high))) return Infinity;
  return leastTransfer(lines, low, high);
}

/** Part of the greatest load that counts as none, as in the program for several couplings. */
const ROUNDING: number = 1e-9;
