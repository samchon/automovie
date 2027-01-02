import type { AutoMovieArchetypeGarmentPiece } from "./AutoMovieArchetypeGarmentPiece";
import { declareDart } from "../../internal/primitives/garment-piece/declareDart";

/** Shared declarations for garment dart composition. */
export namespace AutoMovieArchetypeGarmentDart {
  /** Cut a wedge from the stated chart. Include its intake in the authored width. */
  export function dart(params: AutoMovieArchetypeGarmentPiece.IDart): AutoMovieArchetypeGarmentPiece.IBlock {
    return declareDart(params);
  }
}
