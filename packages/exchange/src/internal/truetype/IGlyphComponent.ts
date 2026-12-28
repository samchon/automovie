/** One glyph placed within a composite glyph. */
export interface IGlyphComponent {
  /** Glyph index of the component. */
  readonly glyph: number;

  /** Whether the composite takes the origin of this component. */
  readonly metrics: boolean;

  /** Matrix [a b; c d] applied to its points: x' = a x + c y, y' = b x + d y. */
  readonly matrix: readonly [number, number, number, number];

  /**
   * An offset in font units, or two point numbers that are to coincide: one of the
   * outline composed so far and one of the component after its matrix.
   */
  readonly place:
    | { readonly type: "offset"; readonly x: number; readonly y: number }
    | { readonly type: "points"; readonly base: number; readonly own: number };
}
