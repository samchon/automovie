import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration as D,
} from "@automovie/interface";

import { declareLayer } from "../../internal/garment-assembly/declareLayer";
import { declareDressing } from "../../internal/garment-assembly/declareDressing";

/** Wear any combination of cuts, innermost first. */
export namespace AutoMovieArchetypeDressing {
  export interface ILayer extends Omit<IAutoMovieDressing.ILayer, "garment"> {
    readonly garment: D;
  }

  /** Initial panel frames and opening constraints for this use of a cut. */
  export interface IParams extends ILayer {
    readonly placements?: Readonly<Record<string, D.IPlacement>>;
    readonly holds?: D["holds"];
    readonly passages?: D["passages"];
  }

  export interface IStack extends Omit<IAutoMovieDressing, "type" | "location" | "layers"> {
    /** Each entry is one SDK layer or a group already ordered from the skin outward. */
    readonly layers: readonly (IAutoMovieDressing.ILayer | readonly IAutoMovieDressing.ILayer[])[];
  }

  /** The original cut retains its supports, passages and placements. */
  export function layer(params: IParams): ILayer {
    return declareLayer(params);
  }

  /** Coverage regions refer to layer ids, including layers in groups. */
  export function draft(location: IAutoMovieCompilerLocation | undefined, params: IStack): IAutoMovieDressing {
    return declareDressing(location, params);
  }
}
