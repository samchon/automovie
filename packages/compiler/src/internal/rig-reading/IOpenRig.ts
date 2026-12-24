import type { IAutoMovieModelRig, IAutoMovieRig } from "@automovie/interface";

/** A rig in which an end may still lack its place at rest. */
export interface IOpenRig extends Omit<IAutoMovieRig, "ends" | "location"> {
  /** The ends. */
  readonly ends: readonly IAutoMovieModelRig.IEnd[];
}
