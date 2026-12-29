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

  /** Entrances keyed by literal name on this car. Omission declares none. */
  entrances?: Readonly<Record<string, IAutoMovieEnvironmentCarrierCar.IEntrance>>;

  /** Joints for stops that select a site directly. Omission means none. */
  joints?: readonly string[];

  /**
   * How far each of those joints stands from its rest when open, in its own unit:
   * degrees for a hinge, metres for a slide. Absent, at the farther end of its travel.
   */
  values?: Readonly<Record<string, number>>;
}

export namespace IAutoMovieEnvironmentCarrierCar {
  /** A named way in or out, independent of the name of its site. */
  export interface IEntrance {
    /** Public aperture or surface site on this car. */
    readonly site: string;

    /** Controls in the order of the corresponding landing controls. Omission means none. */
    readonly joints?: readonly string[];
  }
}
