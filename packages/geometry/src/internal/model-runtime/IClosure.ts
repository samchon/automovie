/** What closes a loop of two joints, and how closely it is followed. Travels are in the unit of each joint. */
export interface IClosure {
  /** How far the loop is open, metres, where both joints are given. At rest it is closed. */
  readonly miss: (driver: number, followed: number) => number;

  /**
   * The farthest that the loop opens on the straight way between two rows, metres.
   *
   * A bound of the whole way certifies the span. Readings alone do not, so an owner that has no
   * bound must tell it.
   */
  readonly opening: (from: IClosure.Row, to: IClosure.Row) => number;

  /**
   * Exact branch through rest where known. Null means the branch ends before this station.
   *
   * @param near The followed joint as the rows before it predict, which picks among equal places.
   */
  readonly solve?: (driver: number, near: number) => number | null;

  /** Both ends of the driving joint, the first one at or below 0 and the last one at or above it. */
  readonly ends: readonly [number, number];

  /** How far the loop may be open between two rows, metres. */
  readonly within: number;

  /** How far it may be open at a row, which is rounding alone, metres. */
  readonly met: number;

  /** The farthest that the followed joint goes between two rows. */
  readonly most: number;

  /** A small travel of the driving and of the followed joint, over which the change of the distance is read. */
  readonly probe: IClosure.Row;

  /** Optional upper bound on one coarse driver station span (for example, 45 deg on a rotary driver). */
  readonly maxStep?: number;
}
export namespace IClosure {
  /** Places of the driving and of the followed joint. */
  export type Row = readonly [driver: number, followed: number];

  /** How far a loop can be followed. */
  export interface IResult {
    /** The rows, the driving joint's places rising, with rest among them. */
    readonly rows: readonly Row[];

    /** Places of the driving joint beyond which the loop cannot be closed. */
    readonly stops: readonly number[];
  }
}
