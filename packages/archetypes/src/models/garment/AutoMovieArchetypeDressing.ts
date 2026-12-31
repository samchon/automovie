import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
} from "@automovie/interface";

import { declareDressing } from "../../internal/garment-assembly/declareDressing";
import { declareLayer } from "../../internal/garment-assembly/declareLayer";

/** Wear any combination of cuts, innermost first. */
export namespace AutoMovieArchetypeDressing {
  export interface ILayer extends Omit<IAutoMovieDressing.ILayer, "garment"> {
    readonly garment: IAutoMovieGarmentDeclaration;
  }

  /** Support and opening requirements for one occurrence of an inline cut. */
  export interface IParams extends ILayer {
    readonly holds?: IAutoMovieGarmentDeclaration["holds"];
    /**
     * Replace the passage list for this use. An empty list clears it.
     * Name closures on the assembled cut, layers in the dressing and sections on its wearer.
     * A fit checks a measured rectangular aperture in one state. Girth alone checks length.
     */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
  }

  /** A shared cut keeps its own openings. The compiler applies these lists after resolving it. */
  export interface IReference extends Omit<IAutoMovieDressing.ILayer, "garment"> {
    readonly garment: Exclude<IAutoMovieDressing.ILayer["garment"], IAutoMovieGarmentDeclaration>;
    /** Replace only this use's supports. An empty list releases the held rims. */
    readonly holds?: IAutoMovieGarmentDeclaration["holds"];
    /**
     * Use this occurrence's closure state and intervening layer IDs in each fit.
     * Omission inherits the referenced list. An empty list clears it.
     */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
  }

  export interface IStack extends Omit<
    IAutoMovieDressing,
    "type" | "location" | "layers"
  > {
    /** Each entry is one SDK layer or a group already ordered from the skin outward. */
    readonly layers: readonly (IAutoMovieDressing.ILayer | readonly IAutoMovieDressing.ILayer[])[];
  }

  /** The original cut retains its supports, passages and placements. The layer names its own frames by piece id. */
  export function layer(params: IReference): IReference;
  export function layer(params: IParams): ILayer;
  export function layer(params: IParams | IReference): ILayer | IReference {
    return declareLayer(params);
  }

  /** Coverage regions refer to layer ids, including layers in groups. */
  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IStack,
  ): IAutoMovieDressing {
    return declareDressing(location, params);
  }
}
