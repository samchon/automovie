import type { IAutoMovieEnvironmentModelSource } from "./IAutoMovieEnvironmentModelSource";

/** One car on its way. */
export interface IAutoMovieEnvironmentCarrierCar {
  /** Id, unique among the cars and sections, and neither `stops` nor `walls`. */
  id: string;

  /** The car. On a path its `+Z` looks along it. */
  model: IAutoMovieEnvironmentModelSource;

  /** Id of the site that runs on the way; the model's origin when absent. */
  runs?: string;

  /** Where it stands before any motion: metres along the way, or the id of a stop. */
  rest: number | string;

  /** Whether its joints, and the doors of the stop where it stands, are open at rest. */
  open?: boolean;

  /** Ids of the joints that open it; none when absent. */
  joints?: readonly string[];

  /**
   * How far each of those joints stands from its rest when open, in its own unit:
   * degrees for a hinge, metres for a slide. Absent, at the farther end of its travel.
   */
  values?: Readonly<Record<string, number>>;
}
