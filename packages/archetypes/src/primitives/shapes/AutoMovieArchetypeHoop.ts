import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareHoopArc } from "../../internal/primitives/hoop/declareHoopArc";
import { declareHoopWhole } from "../../internal/primitives/hoop/declareHoopWhole";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Hoops in the local X, Y plane of a part, with their base looking along the leaf's `-Z`. */
export namespace AutoMovieArchetypeHoop {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A held stretch of a hoop in metres. `at` is its middle angle in degrees. */
  export interface IGrip {
    readonly at: Measure;
    readonly length: Measure;
  }

  /** Straight runs around a hoop, by their count and the angle of the first corner in degrees. */
  export interface ISides {
    readonly count: Measure;
    readonly first: Measure;
  }

  /** Inputs of one whole hoop in the part's X, Y plane. */
  export interface IWholeInput extends IAutoMovieArchetypeSolid {
    readonly radius: Measure;
    readonly tube: Measure;
    readonly grips?: Readonly<Record<string, IGrip>>;
    readonly sides?: ISides;
  }

  /** Inputs of one arc of a hoop in the part's X, Y plane. */
  export interface IArcInput extends IAutoMovieArchetypeSolid {
    readonly radius: Measure;
    readonly tube: Measure;
    readonly from: Measure;
    readonly to: Measure;
  }

  /** Declare a whole hoop around the part's `-Z` axis, looked along the base's `+Y`. */
  export function whole(input: IWholeInput): IAutoMoviePartLeaf {
    return declareHoopWhole(input);
  }

  /** Declare an arc of a hoop from `from` to `to` degrees. */
  export function arc(input: IArcInput): IAutoMoviePartLeaf {
    return declareHoopArc(input);
  }
}
