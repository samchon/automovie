import { type IMotionKeyFraction } from "../motionKeyFraction";
import type { ISturmPoint } from "./ISturmPoint";

/** A square-free Sturm sequence and its evaluator. */
export interface ISturm {
  readonly squareFree: readonly bigint[];
  at(x: IMotionKeyFraction): ISturmPoint;
}
