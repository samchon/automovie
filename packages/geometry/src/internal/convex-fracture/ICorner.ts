import { type IPlane } from "./IPlane";
import { type IPoint } from "./IPoint";

/** One exact corner of a convex cell with every plane that passes through it. */
export interface ICorner {
  point: IPoint;
  planes: IPlane[];
}
