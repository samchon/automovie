import type { IStrokeKnot } from "./IStrokeKnot";

/** Coefficients for a segment's prescribed velocity and drag on one span. */
export interface IStrokeSpan {
  first: IStrokeKnot;
  delta: IStrokeKnot;
}
