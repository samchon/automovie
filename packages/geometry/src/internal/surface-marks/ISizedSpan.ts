import type { ISpan } from "./ISpan";
import type { IThinWidth } from "./IThinWidth";

/** A box in which a surface is divided to one size. */
export interface ISizedSpan extends ISpan {
  /** Greatest edge in it, metres. */
  readonly size: number;

  /** Thin widths in it that need finer edges where they meet the surface. */
  readonly thin: readonly IThinWidth[];
}
