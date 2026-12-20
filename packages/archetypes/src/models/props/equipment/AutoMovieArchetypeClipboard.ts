import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { StationeryDrawModel } from "../../../internal/handheld-accessories/StationeryDrawModel";
import { createClipboardArchetype } from "../../../internal/handheld-accessories/createClipboardArchetype";

/**
 * Constructs an Esselte clipboard proxy with a writing face and near-edge
 * pinch.
 */
export namespace AutoMovieArchetypeClipboard {
  /**
   * Build a level A4 clipboard with its near edge at model `+Z`.
   *
   * Both catalogue entries use a 232 by 349 millimetre board, 3 millimetres
   * thick. The upper writing frame uses model `-Z` as its head direction.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeClipboard.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClipboard.Affordance,
    StationeryDrawDimension
  > {
    return createClipboardArchetype(params, seed);
  }

  /* The contacts and dimensions of {@link AutoMovieArchetypeClipboard}. */
  /** Optional scene ID and a recorded Esselte clipboard model. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `stationery`. */
    id?: string;
    /** Selects `56055` or `604037`. Supply a seed when omitting the model. */
    model?: StationeryDrawModel;
  }

  /** Upward writing `face` and a precision `grip` at the `+Z` edge. */
  export type Affordance = "face" | "grip";

  /**
   * Board width in X, length in Z and thickness in Y, in metres. Model mass is
   * in kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";
}
