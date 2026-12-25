import type { IHumanHairGroup } from "./IHumanHairGroup";

/** One strip laid over the hairs of a lock. A round lock has two that cross. */
export interface IHumanHairLockCard {
  readonly group: IHumanHairGroup;

  /** Whether the strip spans the depth of the lock and not its width. */
  readonly deep: boolean;

  /** Whether another strip of the lock crosses it. */
  readonly crossed: boolean;

  /** Vertices across, two for a flat strip and three for an arched one. */
  readonly columns: number;

  /** Rail vertices at every station of the leader, row by row, figure metres. */
  readonly rails: Float64Array;

  /** Place of every station along the strip, from zero at the root to one. */
  readonly along: Float64Array;

  /** Stations kept in the mesh, in order. */
  readonly rows: readonly number[];

  /**
   * The members in the lock, hair by hair and three numbers a station: place along its
   * width and along its depth from minus one to one, and along it from zero to one.
   */
  readonly paths: Float64Array;

  /** Half of the width and of the depth of the lock at every station, metres. */
  readonly halves: Float64Array;

  /** Length along the middle, metres. */
  readonly length: number;
}
