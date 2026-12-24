import { type IPlane } from "./IPlane";
import { type Scalar } from "./Scalar";

export interface INeighbor {
  index: number;
  plane: IPlane;
  squared: Scalar;
}
