import type { IGaussLegendreRule } from "./IGaussLegendreRule";
import { gaussLegendreRule } from "./gaussLegendreRule";

/**
 * The rule of eight nodes, exact through degree 15.
 *
 * Curve length, split seam, view section and spectral quadrature share it; each keeps its own
 * panels, affine map and summation order.
 */
export const GAUSS_LEGENDRE_8: IGaussLegendreRule = gaussLegendreRule(8);
