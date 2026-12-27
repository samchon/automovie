import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createBookcaseArchetype } from "../../internal/storage-mechanisms/createBookcaseArchetype";
import type { AutoMovieArchetypeStorage } from "./AutoMovieArchetypeStorage";

/** Constructs an open bookcase with individually addressable shelves. */
export namespace AutoMovieArchetypeBookcase {
  /**
   * Build a floor-standing bookcase with open shelves.
   *
   * The lowest shelf lies on the base board, and the shelves divide the height
   * from there to the roof into equal bays.
   *
   * @example
   *   const low = AutoMovieArchetypeBookcase.create({
   *     location,
   *     height: 1.06,
   *     shelves: 3,
   *     mass: 20,
   *   });
   *
   * @param params The mass, and optionally the model ID, any size and the count
   *   of shelves. A size left out is that of a BILLY bookcase.
   * @param seed Accepted as every storage factory accepts one. No size is drawn.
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
  /**
   * Body width, depth and height, the boards' thickness and the base board's
   * height in metres, and the empty mass in kilograms.
   */
  export type Dimension =
    | "depth"
    | "height"
    | "mass"
    | "panel"
    | "plinth"
    | "width";

  /**
   * The `+X` side `push` surface, the roof `top` surface and `shelf1`
   * onward from the bottom.
   */
  export type Affordance = "push" | "top" | `shelf${number}`;

  /**
   * Optional scene ID, sizes, mass and count of shelves. See the `bookcase` row
   * of `AutoMovieArchetypeStorage.REFERENCE`.
   */
  export type IParams = Pick<
    AutoMovieArchetypeStorage.IParams,
    "location" | "id" | "colors" | "detail" | "shelves" | Dimension
  >;

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 34 } as const;
}
