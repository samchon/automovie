/** The points of a loose part between two of its changes. */
export interface ILooseShape {
  /** Places at rest, x, y, z of each point. */
  readonly rest: Float64Array;

  /** Numbers of the points of each cell. */
  readonly cells: ArrayLike<number>;

  /** How many points a cell has: 2 in a cord, 3 in a sheet, 4 in a volume. */
  readonly size: number;

  /** Offsets of incident cells in source order, when this topology serves several reads. */
  readonly incident?: (points: readonly number[]) => readonly number[];
}
