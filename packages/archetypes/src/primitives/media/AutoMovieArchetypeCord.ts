import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartYield,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareCordFlat } from "../../internal/primitives/cord/declareCordFlat";
import { declareCordRound } from "../../internal/primitives/cord/declareCordRound";
import type { IAutoMovieArchetypeSolid } from "../shapes/IAutoMovieArchetypeSolid";

/** Limp cords through local points, held where fixed joins meet their end ports. */
export namespace AutoMovieArchetypeCord {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type Point =
    | readonly [Measure, Measure, Measure]
    | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;
  type End =
    | Point
    | IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;
  type CordYield = Extract<IAutoMoviePartYield, { readonly type: "cord" }>;

  /** Common points or local anchors of one cord in its own frame. */
  export interface IBaseInput extends IAutoMovieArchetypeSolid {
    readonly points: readonly End[];
    readonly yields: IAutoMovieModelDeclaration.IBind<CordYield, string>;
  }

  /** A round cord with one radius along its path. */
  export interface IRoundInput extends IBaseInput {
    readonly radius: Measure;
  }

  /** A flat cord with a rectangular section along its path. */
  export interface IFlatInput extends IBaseInput {
    readonly width: Measure;
    readonly thickness: Measure;
    readonly across: Point;
  }

  /** Declare a round cord through local points. */
  export function round(input: IRoundInput): IAutoMoviePartLeaf {
    return declareCordRound(input);
  }

  /** Declare a flat cord through local points. */
  export function flat(input: IFlatInput): IAutoMoviePartLeaf {
    return declareCordFlat(input);
  }
}
