import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareBookcasePart } from "../../internal/templates/bookcase/part-templates/furniture/declareBookcasePart";

/** Constructs an open bookcase with individually addressable shelves. */
export namespace AutoMovieArchetypeBookcase {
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

  /** Optional scene ID, sizes, mass and count of shelves. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    colors?: Readonly<
      Partial<Record<"case" | "front" | "lining" | "slides" | "pulls", string>>
    >;
    detail?: "low" | "high";
    shelves?: number;
    width?: number;
    depth?: number;
    height?: number;
    panel?: number;
    plinth?: number;
    mass?: number;
  }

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
    return declareBookcasePart(params);
  }
}
