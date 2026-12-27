import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareStoragePart } from "../../internal/part-templates/furniture/declareStoragePart";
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

  /** What a bookcase part is made to. A size left out is that of a BILLY bookcase. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Count of shelves, the one on the base board counted. Default 5. */
    readonly shelves?: number;

    /** Mass of the empty bookcase, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a bookcase as a part whose sites and ports carry the names of {@link Affordance}. Its
   * `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareStoragePart({ ...params, kind: "bookcase" });
  }
}
