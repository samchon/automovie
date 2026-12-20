import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createBookArchetype } from "../../../internal/handheld-accessories/createBookArchetype";

/** Constructs a closed book with independently moving cover and leaf. */
export namespace AutoMovieArchetypeBook {
  /**
   * Build a closed book resting on its back at model Y zero.
   *
   * The spine grip stays at `-X`. The `hinge` carries the front cover's face
   * and edge, and `page` carries a separate leaf and its edge grip. Both
   * controls have 180 degrees of authored travel.
   *
   * @param params The source, variant and physical measurements.
   * @param seed Selects unspecified catalogue values.
   * @returns A stationery declaration for the model compiler.
   */
  export function create(
    params: AutoMovieArchetypeBook.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBook.Affordance,
    StationeryDrawDimension
  > {
    return createBookArchetype(params, seed);
  }

  /**
   * Fixed spine `grip`, front-cover `hinge` with `face` and `edge`, and
   * separate leaf `page` with `page-edge`.
   */
  export type Affordance =
    | "edge"
    | "face"
    | "grip"
    | "hinge"
    | "page"
    | "page-edge";

  /**
   * Closed width across X, length along Z and thickness along Y in metres. Mass
   * is in kilograms. The separate turning leaf is measured in metres.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width" | "leaf";


  /** Measurements for one physical specimen. */
  export interface IParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
  }
}
