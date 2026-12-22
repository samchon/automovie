import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { createBookcaseArchetype } from "../../internal/storage-mechanisms/createBookcaseArchetype";
import type { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** Constructs an open bookcase with individually addressable shelves. */
export namespace AutoMovieArchetypeBookcase {
  /**
   * Build a floor-standing bookcase with five open shelf supports.
   *
   * The body spans 0.80 by 0.28 metres and stands 2.02 metres high. The
   * supports divide that height into six equal steps.
   *
   * @example
   *   const shelves = AutoMovieArchetypeBookcase.create({ id: "shelves" });
   *   const first = shelves.affordance("shelf1");
   *
   * @param params Optional model ID and fixed dimensions in the band units.
   *   Defaults to ID `storage` and the standard BILLY body size.
   * @param seed Numeric seed for any free dimensions. Without it a free
   *   dimension is refused.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBookcase.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBookcase.Affordance,
    AutoMovieArchetypeStorage.Dimension
  > {
    return createBookcaseArchetype(params, seed);
  }

  /* The authorable settings and local contact IDs of {@link AutoMovieArchetypeBookcase}. */
  /** Body width, depth and height in metres and empty mass in kilograms. */
  export type Dimension = "depth" | "height" | "mass" | "width";

  /**
   * The `+X` side `push` surface, the roof `top` surface and `shelf1` through
   * `shelf5` from the bottom.
   */
  export type Affordance = "push" | "top" | `shelf${number}`;

  /**
   * Optional scene ID, width, depth, height and mass. See the `bookcase` row of
   * `AutoMovieArchetypeStorage.BANDS`.
   */
  export type IParams = Pick<
    AutoMovieArchetypeStorage.IParams,
    "location" | "id" | "width" | "depth" | "height" | "mass"
  >;
}
