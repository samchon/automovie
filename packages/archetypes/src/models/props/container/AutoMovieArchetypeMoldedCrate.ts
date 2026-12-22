import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { addMoldedCrateLifts } from "../../../internal/container-geometry/addMoldedCrateLifts";
import { createMoldedCrateArchetype } from "../../../internal/container-geometry/createMoldedCrateArchetype";
import type { AutoMovieArchetypeScenicContainer } from "./AutoMovieArchetypeScenicContainer";

/**
 * Constructs an open molded crate with a supported floor inside its ribbed
 * walls.
 */
export namespace AutoMovieArchetypeMoldedCrate {
  /**
   * Build a ribbed crate around a flat floor, with its bottom at Y zero.
   *
   * The upward `inside` rectangle lies on the floor inside the side walls. The
   * floor top sits at twelve percent of the outer height.
   *
   * @param params Optional scene ID and finite width, depth, height and mass in
   *   their bands. The default ID is `scenicContainer`.
   * @param seed Explicit seed for any sourced ranges.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeMoldedCrate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMoldedCrate.Affordance,
    AutoMovieArchetypeMoldedCrate.Dimension
  > {
    return addMoldedCrateLifts(createMoldedCrateArchetype(params, seed));
  }

  /**
   * Outer width, depth and height in metres, and estimated crate mass in
   * kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /**
   * `inside` is the upward rectangle supported by the crate floor within its
   * walls. `frontLeftLift`, `frontRightLift`, `rearLeftLift` and
   * `rearRightLift` are hook grips under the side rims, left `+X`, front `+Z`,
   * the hand closing along `+Z`.
   */
  export type Affordance =
    | "inside"
    | "frontLeftLift"
    | "frontRightLift"
    | "rearLeftLift"
    | "rearRightLift";

  /**
   * Optional scene ID and finite outside dimensions and mass within the
   * molded-crate bands.
   */
  export type IParams = Pick<
    AutoMovieArchetypeScenicContainer.IParams,
    "location" | "id" | "width" | "depth" | "height" | "mass"
  >;
}
