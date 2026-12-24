import type { AutoMovieStagingUnit, IAutoMovieStagingOpponentLimit } from "@automovie/interface";

/** One compared number over the unknowns. An error of 1 is just met, whatever its unit is. */
export interface IPoseRow {
  /** Number of the statement, or -1. */
  readonly statement: number;

  /** Number of the pair of solids, or -1. */
  readonly pair: number;

  /** Name of the direction or value, or `null`. */
  readonly part: string | null;

  /**
   * What asks for the row where no statement does: a limit of the rig, the shared margin of
   * two solids or the place of a common mass. Else `null`.
   */
  readonly limit: IAutoMovieStagingOpponentLimit | null;

  /** The value of the pose. */
  readonly value: number;

  /** Its unit. */
  readonly unit: AutoMovieStagingUnit;

  /** Greatest error that counts as met. */
  readonly tolerance: number;

  /** Weight among the rows of its rank. */
  readonly weight: number;

  /** What the value lacks to its least one, in tolerances. Above 0 it is missed. */
  readonly lower: number;

  /** What the value has to its greatest one, in tolerances. Below 0 it is missed. */
  readonly upper: number;

  /** Change with each unknown, in tolerances for one radian or metre. */
  readonly change: Float64Array;

  /**
   * The change where one unknown grows, when it differs from the one where it falls, or
   * `null`. A value that follows another one by rows has two slopes at a row.
   */
  readonly growing: { readonly unknown: number; readonly change: Float64Array } | null;

  /** Change of the asked value per second, in tolerances. */
  readonly rate: number;

  /** Change of the value per second while no unknown moves, in tolerances, or `null`. */
  readonly drift: number | null;
}
