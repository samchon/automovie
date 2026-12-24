import type { IDrawnUse } from "./IDrawnUse";

/** What a manner draws for one coordinate, with the manner. */
export interface IDrawnPart extends IDrawnUse {
  /** Number of the manner. */
  readonly statement: number;
}
