import type { ISturmPoint } from "./ISturmPoint";
import { type IMotionKeyFraction } from "../motionKeyFraction";

export interface ISturm {
  readonly squareFree: readonly bigint[];
  at(x: IMotionKeyFraction): ISturmPoint;
}
