import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createDrawerUnitArchetype } from "../../internal/storage-mechanisms/createDrawerUnitArchetype";
import { type AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** Constructs chests and filing cabinets with separately sliding drawers. */
export namespace AutoMovieArchetypeDrawerUnit {
  /**
   * Build a three-drawer chest or a four-drawer filing cabinet.
   *
   * Drawers start at `drawer1` at the bottom and move along model `+Z`. Each
   * chest pull moves with its drawer, and `slide1` onward, the middle member of
   * its slides, half as far. Both variants expose side `push` and upper `top`
   * surfaces.
   *
   * @example
   *   const chest = AutoMovieArchetypeDrawerUnit.create(
   *     { location, kind: "chest", model: "3832-E16", height: 0.9, mass: 35 },
   *     1,
   *   );
   *
   * @param params Unit kind, optional scene ID and the applicable dimensions or
   *   chest slide model. Defaults to ID `storage`.
   * @param seed Numeric seed for free dimensions and the chest slide model.
   *   Without it a dimension or slide left free is refused.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeDrawerUnit.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDrawerUnit.Affordance,
    AutoMovieArchetypeStorage.Dimension
  > {
    return createDrawerUnitArchetype(params, seed);
  }

  /**
   * Width, height, depth and drawer travel in metres and empty mass in
   * kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "travel" | "width";

  /**
   * Side `push`, upper `top` and bottom-up `drawer1` onward with its `slide1`,
   * which follows it. A chest also has one carried `pull` per drawer.
   */
  export type Affordance =
    | "push"
    | "top"
    | `drawer${number}`
    | `slide${number}`
    | `pull${number}`;

  /**
   * Selects a chest's slide option or a filing cabinet's full-suspension
   * geometry.
   */
  export type IParams = IChestParams | IFilingCabinetParams;

  /**
   * Accuride 3832E choices providing 12, 14 or 16 inches of chest drawer
   * travel.
   */
  export type Slide = "3832-E12" | "3832-E14" | "3832-E16";

  /**
   * Optional scene ID, body width, depth and height in metres, and mass in
   * kilograms.
   */
  export type IBaseParams = Pick<
    AutoMovieArchetypeStorage.IParams,
    "location" | "id" | "width" | "depth" | "height" | "mass"
  >;

  /**
   * Builds a three-drawer chest with carried pull grips and
   * catalogue-controlled travel.
   */
  export interface IChestParams extends IBaseParams {
    /** Selects the three-drawer chest. */
    kind: "chest";

    /**
     * Selects the Accuride slide and its travel. Required for a chest
     * without a seed.
     */
    model?: Slide;
  }

  /** Builds the four-drawer HON 510 body. Its `travel` band equals 23.5 inches. */
  export interface IFilingCabinetParams
    extends IBaseParams, Pick<AutoMovieArchetypeStorage.IParams, "travel"> {
    /** Selects the four-drawer filing cabinet. */
    kind: "filingCabinet";
  }

  /** Lists the two kind values accepted by `create`. */
  export const KINDS: readonly IParams["kind"][] = ["chest", "filingCabinet"];
}
