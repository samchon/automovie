import type { IRouteBreach } from "./IRouteBreach";
import type { IRouteFoot } from "./IRouteFoot";
import type { IRoutePose } from "./IRoutePose";

/** A body on the ground at one pose. */
export interface IRouteStand {
  readonly pose: IRoutePose;
  /** The contacts, in the order of the body. */
  readonly feet: readonly IRouteFoot[];
  /** World height of the origin, metres. */
  readonly y: number;
  /** World unit normal of the plane through the contacts. */
  readonly up: { readonly x: number; readonly y: number; readonly z: number };
  /** The origin's world place and the quaternion from body to world. */
  readonly placed: Float64Array;
  /** What the ground does not give, or null where it gives all. */
  readonly breach: IRouteBreach | null;
}
