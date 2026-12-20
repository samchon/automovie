import { type Scalar } from "./Scalar";
import { type IPoint } from "./IPoint";

export interface IPlane {
  normal: IPoint;
  offset: Scalar;
}
