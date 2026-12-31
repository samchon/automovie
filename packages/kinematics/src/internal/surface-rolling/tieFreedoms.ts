import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { listLedCoordinates } from "../rig-asking/listLedCoordinates";

/**
 * List the ways in which some coordinates of a rig can move while its couplings hold.
 *
 * A sum with one value, a coordinate that follows others and a share with stated parts each tie
 * coordinates by one linear condition. What no condition ties moves alone. Loops are not among
 * them, because whoever closes them has to solve them.
 *
 * @param rig With plain couplings alone, as `engageTies` gives it.
 * @param values Every coordinate, at which a law that others follow has its slope.
 * @param open Coordinates that may move. All others stay as they are.
 * @returns One change of all coordinates for each way, independent of each other.
 */
export function tieFreedoms(
  rig: IAutoMovieResolvedRig,
  values: Float64Array,
  open: readonly number[],
): readonly Float64Array[] {
  if (open.length === 0) return [];
  const rows: Float64Array[] = [];
  const tie = (
    terms: readonly (readonly [coordinate: number, factor: number])[],
  ): void => {
    const row: Float64Array = new Float64Array(values.length);
    for (const [coordinate, factor] of terms)
      if (open.includes(coordinate)) row[coordinate]! += factor;
    if (row.some((factor: number): boolean => factor !== 0)) rows.push(row);
  };
  for (const coupling of rig.couplings)
    if (coupling.type === "sum" && coupling.least === coupling.most)
      tie(AutoMovieGeometryRigRoomOperations.sumOf(coupling, values).slopes.map((
        { leader, growing },
      ) => [leader, growing] as const));
  for (const { coupling, follower } of listLedCoordinates(rig)) {
    const { slopes } = AutoMovieGeometryRigRoomOperations.followerOf(
      rig,
      coupling,
      follower,
      values,
    )!;
    tie([
      [follower, 1],
      ...slopes.map(({ leader, growing }) => [leader, -growing] as const),
    ]);
  }
  for (const { coordinates, shares } of rig.shares) {
    if (shares === null) continue;
    // A part with no share is fixed. Tie the others to the largest share,
    // even when that coordinate has been taken over by a statement.
    let base = 0;
    for (let slot = 1; slot < coordinates.length; ++slot)
      if (shares[slot]! > shares[base]!) base = slot;
    for (let slot = 0; slot < coordinates.length; ++slot)
      if (slot !== base)
        tie([[coordinates[slot]!, shares[base]!], [coordinates[base]!, -shares[slot]!]]);
  }

  // Each condition gives one coordinate by the others.
  const given: Map<number, Float64Array> = new Map();
  for (const row of rows) {
    const size: number = Math.max(...row.map(Math.abs));
    for (const [coordinate, other] of given)
      subtract(row, other, row[coordinate]!);
    const pivot: number = open.reduce(
      (best: number, one: number): number => (Math.abs(row[one]!) > Math.abs(row[best]!)
        ? one
        : best),
      open[0]!,
    );
    const factor: number = row[pivot]!;
    if (Math.abs(factor) <= NOTHING * size) continue;
    row.forEach((one: number, index: number): void => {
      row[index] = one / factor;
    });
    for (const other of given.values()) subtract(other, row, other[pivot]!);
    given.set(pivot, row);
  }
  return open
    .filter((coordinate: number): boolean => !given.has(coordinate))
    .map((coordinate: number): Float64Array => {
      const way: Float64Array = new Float64Array(values.length);
      way[coordinate] = 1;
      for (const [follower, row] of given) way[follower] = 0 - row[coordinate]!;
      return way;
    });
}

export namespace tieFreedoms {
  /**
   * Prepare a section's independent changes. Shares and plain sums have constant
   * slopes. Products, tables and follower laws must use the current pose.
   * The caller copies a change before scaling it to a steering rate.
   */
  export function prepare(
    rig: IAutoMovieResolvedRig,
    open: readonly number[],
  ): (values: Float64Array) => readonly Float64Array[] {
    if (!open.length) return () => [];
    const constant = rig.couplings.every((coupling) =>
      coupling.type === "sum" && (coupling.least !== coupling.most ||
        (!coupling.tables?.some((table) => table !== null) &&
          !coupling.times?.some((other) => (other ?? -1) >= 0))));
    if (!constant) return (values) => tieFreedoms(rig, values, open);
    let ways: readonly Float64Array[] | undefined;
    return (values) => {
      ways ??= tieFreedoms(rig, values, open);
      return ways;
    };
  }
}

/** Share of the largest factor of a condition below which a factor counts as rounding. */
const NOTHING: number = 1e-12;

function subtract(from: Float64Array, what: Float64Array, times: number): void {
  for (let index: number = 0; index < from.length; ++index)
    from[index]! -= times * what[index]!;
}
