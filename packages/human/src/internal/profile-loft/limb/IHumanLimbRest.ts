import type { IHumanLimbForm } from "./IHumanLimbForm";

/** Where the search for the sections of a limb came to rest. That of a form with the same stations a little apart starts there. */
export interface IHumanLimbRest {
  /** Rounds that this search took. */
  readonly rounds: number;
  /** Chests under breasts that it tried. */
  readonly trials: number;
  /** The farthest that a measure of the chest under breasts is off, against its tolerance. */
  readonly missed: number;
  /** Worst station error in units of its own tolerance when comparing oblique cuts. */
  readonly worst?: number;
  /** Number of requested oblique planes without a measurable cut. */
  readonly absent?: number;
  /** Last measured movement of a settled, directly sampled chest, in callipers.
   * Valid only at the identical axes, projection, outline and measurement targets. */
  readonly balance?: {
    readonly movement: number;
    readonly section: readonly (number | undefined)[];
  };
  /** Mean radius of each station, in millimetres. */
  readonly radii: readonly number[];
  readonly stations: readonly IHumanLimbForm.IStation[];
  /** How far the breasts stand out, in millimetres. */
  readonly height: number;
  /** The section keeps its squareness, so its breadth and depth yield to the tape. */
  readonly held: readonly boolean[];
  /** Squareness that the ribs under the bust carry beyond the line between their neighbours. */
  readonly relief: readonly number[];
}
