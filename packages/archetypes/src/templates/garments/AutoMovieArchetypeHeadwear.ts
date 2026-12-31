import type { IAutoMovieGarmentDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { declareHeadwear } from "../../internal/templates/garments/AutoMovieArchetypeHeadwear/garment-headwear/declareHeadwear";

/** Sewn cap of equal crown gores, a separate band and optional extensions. */
export namespace AutoMovieArchetypeHeadwear {
  export interface IParams {
    /** Finished band circumference and height in metres. */
    readonly girth: number;
    readonly band: number;
    readonly bandFabric?: IAutoMovieGarmentDeclaration.IPiece["fabric"];
    /** Passage through `mouth`, including the free edges of any brim or ear panels. */
    readonly passages?: IAutoMovieGarmentDeclaration["passages"];
    /** Height of each flat gore. */
    readonly crown: number;
    /** @type uint32 @minimum 4 */
    readonly gores: number;
    /** Forward projection at the front sector. */
    readonly brim?: number;
    /** Drop on either side of the front sector. */
    readonly ears?: number;
    readonly allowance: number;
    readonly density: number;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IParams,
  ): IAutoMovieGarmentDeclaration {
    return declareHeadwear(location, params);
  }
}
