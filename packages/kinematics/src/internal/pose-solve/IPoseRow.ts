import type {
  AutoMovieStagingUnit,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { StatementAsk } from "../statement-measuring/StatementAsk";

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

  /** What the statement, the rig or the addition asks for with it. Absent for a value that is no part of an ask. */
  readonly ask?: StatementAsk;

  /** Which entry of a request for several key values made this row. */
  readonly key?: Extract<StatementAsk, { type: "values" }>["values"][number];

  /** Set where other rows of its rank imply it, so that it only leads the steps and is no answer. */
  readonly implied?: true;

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

  /** Signed error at the worse endpoint when the enclosure exceeds the requested width. */
  readonly enclosedError?: number;

  /** Interior target for a step toward a solid contact. The declared upper bound still scores the pose. */
  readonly directUpper?: number;

  /** Interior upper target only when this wish precedes its solid margin in the ranked step. */
  readonly rankedUpper?: number;

  /** Change with each unknown, in tolerances for one radian or metre. */
  readonly change: Float64Array;

  /**
   * The change along a step of all unknowns, or `null` where it is `change`. A value that
   * follows others has two slopes at a corner of its law, and at some places none without a
   * direction. `null` for a row whose change never depends on the step.
   */
  readonly along: ((step: Float64Array) => Float64Array | null) | null;

  /** The two tangents of a rig law at a corner, including the motion of known leaders. */
  readonly corner?: {
    readonly body: number;
    readonly columns: readonly number[];
    readonly tangent: (rates: Float64Array, left: boolean) => {
      readonly change: Float64Array;
      readonly drift: number;
    };
  };

  /** Change of the asked value per second, in tolerances. */
  readonly rate: number;

  /** Change of the value per second while no unknown moves, in tolerances, or `null`. */
  readonly drift: number | null;
}
