import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { EndpointAxis } from "./EndpointAxis";

/**
 * A named support rectangle and its owning prop's motion.
 */
export interface Endpoint {
  /**
   * The transfer argument identifying the support.
   */
  axis: EndpointAxis;
  /**
   * Read the owning prop's world frame at a film second.
   */
  frame(seconds: number): IAutoMovieRigidTransform;
  /**
   * The owning prop's world frame at the transfer start.
   */
  propFrame: IAutoMovieRigidTransform;
  /**
   * Whether the prop is proven to stay at this frame through trailing
   * touchdown (`IAutoMovieMotionHumanPropReader.restsThrough`).
   */
  rests: boolean;
  /**
   * The rectangle's world origin at the transfer start, metres.
   */
  origin: IAutoMovieVector3;
  /**
   * The rectangle's world orientation at the transfer start.
   */
  rotation: IAutoMovieQuaternion;
  /**
   * The rectangle's local half-width, metres.
   */
  x: number;
  /**
   * The rectangle's local half-depth, metres.
   */
  z: number;
}
