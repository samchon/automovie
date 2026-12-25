import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

/** The read boats by kind, each whole; a launch is stated by its bands alone. */
export interface IBoatModels {
  /** The read rowboats, each with the blades of its oars. */
  rowboat: Readonly<
    Record<
      string,
      Readonly<Partial<Record<AutoMovieArchetypeBoat.Dimension, number>>>
    >
  >;

  /** The read canoes. */
  canoe: Readonly<
    Record<string, Readonly<IBoatModels.ICanoe>>
  >;
}
export namespace IBoatModels {
  /** A read canoe: its hull, metres, and the options it is built in. */
  export interface ICanoe extends Record<
    "length" | "beam" | "depth" | "endHeight",
    number
  > {
    /** The mass of the hull in each layup, kilograms. */
    layups: Readonly<Record<string, number>>;
  }
}
