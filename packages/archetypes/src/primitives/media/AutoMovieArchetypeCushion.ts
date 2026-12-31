import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
  IAutoMoviePartYield,
} from "@automovie/interface";

import { declareCushionPart } from "../../internal/primitives/cushion/declareCushionPart";
import type { IAutoMovieArchetypeSolid } from "../shapes/IAutoMovieArchetypeSolid";

/** A yielding block with measured load and depth readings and a pressed upper face. */
export namespace AutoMovieArchetypeCushion {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;
  type SqueezeYield = Extract<IAutoMoviePartYield, { readonly type: "squeeze" }>;

  /** Inputs of one cushion in metres, with its own measured squeeze readings. */
  export interface IInput extends IAutoMovieArchetypeSolid {
    readonly width: Measure;
    readonly height: Measure;
    readonly depth: Measure;
    /** Corner share of the shortest side in its default rounded drawing. */
    readonly round: Measure;
    readonly yields: IAutoMovieModelDeclaration.IBind<SqueezeYield, string>;
  }

  /** Declare a yielding block with rest and pressed-top contacts. */
  export function part(input: IInput): IAutoMoviePartLeaf {
    return declareCushionPart(input);
  }
}
