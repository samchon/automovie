import type { IGridRoots } from "./solveUnitPolynomialRoots/IGridRoots";

/** Exact degree class after subtracting a bound and taking the requested derivatives. */
export interface ICubicRoots extends IGridRoots {
  readonly type: "constant" | "affine" | "polynomial";
}
