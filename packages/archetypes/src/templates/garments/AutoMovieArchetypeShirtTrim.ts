import { collarPart } from "../../internal/templates/shirt-trim/collarPart";
import { cuffPart } from "../../internal/templates/shirt-trim/cuffPart";
import type { AutoMovieArchetypeGarmentPiece } from "../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import type { AutoMovieArchetypeShirt } from "./AutoMovieArchetypeShirt";

/** Details sewn to a shirt at the neckline and wrists. */
export namespace AutoMovieArchetypeShirtTrim {
  /** Declare the collar stand and leaf for the supplied neckline. */
  export function collar(params: AutoMovieArchetypeShirt.ICollarOptions): AutoMovieArchetypeShirt.IAddition {
    return collarPart(params);
  }

  /** Declare cuff edges and any buttons on their exposed sides. */
  export function cuffs(params: AutoMovieArchetypeShirt.ICuffsOptions): Required<
    Pick<AutoMovieArchetypeGarmentPiece.IPart, "sites" | "solids">
  > {
    return cuffPart(params);
  }
}
