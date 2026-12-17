import type { AutoMovieArchetypeShirt } from "../../garment/AutoMovieArchetypeShirt";
import type { IShirtSide } from "./IShirtSide";

export interface IShirtDraft extends AutoMovieArchetypeShirt.IDraft {
  /** Resolved widths of the left and right sides. */
  readonly sides: readonly [IShirtSide, IShirtSide];
}
