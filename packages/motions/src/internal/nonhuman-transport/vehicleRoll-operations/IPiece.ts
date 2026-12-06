import type { IQuadrature } from "./IQuadrature";

/** A grid piece and its prepared quadrature. */
export interface IPiece extends IQuadrature {
  readonly start: number;
}
