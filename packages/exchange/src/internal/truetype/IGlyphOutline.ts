import type { IOutlinePoint } from "./IOutlinePoint";

/** Numbered points of a glyph, on and off its curves, with the last point of each contour. */
export interface IGlyphOutline {
  /** Points in the order in which the format numbers them. */
  readonly points: IOutlinePoint[];

  /** Index of the last point of each contour, increasing. */
  readonly ends: number[];

  /** Levels of components below the glyph: 0 for a simple one. */
  depth: number;

  /** The x of the glyph's origin among its points: its box's left edge less its side bearing. */
  origin: number;
}
