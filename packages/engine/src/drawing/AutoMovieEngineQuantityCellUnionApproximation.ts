/**
 * The exact reason a logical volume's quantity is an approximation.
 *
 * Stated once and attached to the volume finding, so nobody has to find it in a
 * document to know that the number they are about to order concrete against is
 * a sum over cells rather than the volume of their union.
 */
export const AutoMovieEngineQuantityCellUnionApproximation: string =
  "a logical volume stated as convex cells is the union of them, and this is the sum of the cells: overlapping cells are counted once each. A volume stated as a closed boundary shell is measured exactly, and a space that declares itself faceted is reported as a gap of its own";
