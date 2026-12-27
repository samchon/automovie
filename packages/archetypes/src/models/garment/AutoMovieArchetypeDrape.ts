import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { assembleGarment } from "../../internal/garment-assembly/assembleGarment";
import { declareSling } from "../../internal/garment-cover/declareSling";
import type { AutoMovieArchetypeGarment as G } from "./AutoMovieArchetypeGarment";

/** Shoulder-supported sheets and strapped mounts. Add hardware on the named sites. */
export namespace AutoMovieArchetypeDrape {
  export interface IParams {
    readonly panel: D.IPiece;
    readonly straps: readonly G.IStrap[];
    readonly sites: readonly IAutoMovieGarmentSite[];
  }

  export function sling(params: IParams): G.IBlock {
    return declareSling(params);
  }

  export interface IDraft {
    readonly cut: IParams;
    readonly density: number;
    readonly fabric?: D["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IDraft,
  ): D {
    return assembleGarment(location, {
      id: params.cut.panel.id,
      density: params.density,
      fabric: params.fabric,
      spacing: params.spacing,
      parts: [declareSling(params.cut)],
    });
  }
}
