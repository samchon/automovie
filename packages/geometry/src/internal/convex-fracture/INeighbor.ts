import { type Scalar } from "./Scalar";
import { type IPlane } from "./IPlane";

export interface INeighbor {
  index: number;
  plane: IPlane;
  squared: Scalar;
}
