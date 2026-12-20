import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createCargoPodArchetype } from "../../../internal/container-geometry/createCargoPodArchetype";
import type { AutoMovieArchetypeScenicContainer } from "./AutoMovieArchetypeScenicContainer";

/**
 * Constructs a faceted cargo pod with a supported cap and a lower mounting
 * socket.
 */
export namespace AutoMovieArchetypeCargoPod {
  /**
   * Build a cargo pod with a bottom centre at the model origin.
   *
   * The cap narrows toward the upward `top` footprint. The bottom `mount`
   * socket faces up at Y zero for mounting above another contact.
   *
   * @param params Optional scene ID and finite width, depth, height and mass in
   *   their bands. The default ID is `scenicContainer`.
   * @param seed Explicit seed for any sourced ranges.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCargoPod.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCargoPod.Affordance,
    AutoMovieArchetypeCargoPod.Dimension
  > {
    return createCargoPodArchetype(params, seed);
  }

  /**
   * Outer width, depth and height in metres, and estimated whole pod mass in
   * kilograms.
   */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /** Supported upper `top` footprint and bottom-centre `mount` socket. */
  export type Affordance = "mount" | "top";

  /** Optional scene ID and measurements admitted by the cargo-pod bands. */
  export type IParams = Pick<
    AutoMovieArchetypeScenicContainer.IParams,
    "location" | "id" | "width" | "depth" | "height" | "mass"
  >;
}
