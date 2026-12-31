import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { declareSling } from "../../internal/garment-cover/declareSling";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

/** Shoulder-supported sheets and strapped mounts. Add hardware on the named sites. */
export namespace AutoMovieArchetypeDrape {
  export interface IParams {
    readonly panel: IAutoMovieGarmentDeclaration.IPiece;
    readonly straps: readonly AutoMovieArchetypeGarment.IStrap[];
    readonly sites: readonly IAutoMovieGarmentSite[];
  }

  export function sling(params: IParams): AutoMovieArchetypeGarment.IBlock {
    return declareSling(params);
  }

  export interface IDraft {
    readonly cut: IParams;
    readonly density: number;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IDraft,
  ): IAutoMovieGarmentDeclaration {
    return AutoMovieArchetypeGarment.draft(location, {
      id: params.cut.panel.id,
      density: params.density,
      fabric: params.fabric,
      spacing: params.spacing,
      parts: [sling(params.cut)],
    });
  }
}
