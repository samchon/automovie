import { QUANTITY_CELL_UNION_APPROXIMATION } from "../internal/quantity-takeoff/QUANTITY_CELL_UNION_APPROXIMATION";

/**
 * The exact reason a logical volume's quantity is an approximation.
 *
 * Stated once and attached to the volume finding, so nobody has to find it in a
 * document to know that the number they are about to order concrete against is
 * a sum over cells rather than the volume of their union.
 */
export const AutoMovieEngineQuantityCellUnionApproximation: string = QUANTITY_CELL_UNION_APPROXIMATION;
