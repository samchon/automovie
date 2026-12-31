import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { declareStonePart } from "../../internal/primitives/stone/declareStonePart";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Irregular faceted stones standing on a flat base. */
export namespace AutoMovieArchetypeStone {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Inputs of one irregular stone whose plan is centred on its origin. */
  export interface IPart extends IAutoMovieArchetypeSolid {
    /** Extent along X, metres; without `breadth` also its greatest level extent. */
    readonly diameter: Measure;
    /** Extent along Y from the base to the top, metres. */
    readonly height?: Measure;
    /** Extent along Z, metres. */
    readonly breadth?: Measure;
    /** Whole number of corners drawn before the base is cut. */
    readonly corners?: Measure;
    /** Seed for the outline, in sixteen hexadecimal digits. */
    readonly seed: string;
  }

  /** Declare an irregular stone solid with its base port on the flat bottom. */
  export function part(input: IPart): IAutoMoviePartLeaf {
    return declareStonePart(input);
  }
}
