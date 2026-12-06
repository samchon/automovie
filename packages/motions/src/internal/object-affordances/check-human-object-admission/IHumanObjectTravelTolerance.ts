/**
 * How far an articulation's travel may stand from the one checked, in its own
 * unit (`IAutoMovieAffordance.travel`): the film's site attitude for a turn,
 * its site distance for a run.
 */
export interface IHumanObjectTravelTolerance {
  /** The tolerance. */
  within: number;

  /** Its unit. */
  unit: "deg" | "m";
}
