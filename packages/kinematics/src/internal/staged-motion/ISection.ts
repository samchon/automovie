/** What holds during a part of the time in which no placement, order or relation changes. */
export interface ISection {
  /** Numbers of the computed bodies, a holder before what it holds. */
  readonly order: Int32Array;

  /** Number of the placement of each body of the motion, -1 for one that does not exist. */
  readonly placements: Int32Array;

  /** Numbers of the relations that hold. */
  readonly relations: Int32Array;
}
