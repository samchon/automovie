import { type IPoint } from "./IPoint";
import { type Scalar } from "./Scalar";

export interface IPlane {
  normal: IPoint;
  offset: Scalar;
}
