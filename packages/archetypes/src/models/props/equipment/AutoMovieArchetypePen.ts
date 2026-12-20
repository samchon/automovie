import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createPenArchetype } from "../../../internal/handheld-accessories/createPenArchetype";

/** Constructs a pen with a precision grasp and an axial tip. */
export namespace AutoMovieArchetypePen {
  /**
   * Build a cylindrical pen with its base at Z zero and tip toward `+Z`.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypePen.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePen.Affordance,
    StationeryDrawDimension
  > {
    return createPenArchetype(params, seed);
  }

  /** Precision `grip` on the barrel and axial `face` at the `+Z` writing tip. */
  export type Affordance = "face" | "grip";

  /**
   * Barrel length along Z and diameter as `thickness`, in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness";


  /** Measurements for one physical specimen. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }
}
