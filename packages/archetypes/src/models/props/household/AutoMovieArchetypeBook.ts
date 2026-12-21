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

  /**
   * Reference paperback specimen for gallery display and callers without a
   * measured book: 133 by 206 mm closed footprint, 24 mm thickness, 0.1 mm
   * turning leaf and 0.25 kg mass. Pass all five dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<Pick<IParams, Dimension>> = {
    length: 0.206,
    width: 0.133,
    thickness: 0.024,
    leaf: 0.0001,
    mass: 0.25,
  };
}
