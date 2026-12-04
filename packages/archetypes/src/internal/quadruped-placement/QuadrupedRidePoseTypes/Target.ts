import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IOriented } from "../../quadruped-anatomy/QuadrupedLimb";
import { type IConstraint } from "../../quadruped-anatomy/QuadrupedRootRange";
import { type Bone } from "../../quadruped-anatomy/QuadrupedScapula";

/**
 * One sample's unchanged endpoint, relative fold and fixed neutral attachment.
 */
export interface Target {
  /*
   * Chain and terminal-axis binding used for this sample.
   */
  solver: IOriented;
  /*
   * Terminal endpoint, already including its sole clearance.
   */
  endpoint: IAutoMovieVector3;
  /*
   * Declared relative carpus/hock fold, degrees.
   */
  fold: number;
  /*
   * Proximal joint before the common body-root displacement.
   */
  attachment: IAutoMovieVector3;
  /*
   * A fore limb's shoulder blade.
   */
  blade?: Bone;
  /*
   * The root constraint this target yields, read again once the root is chosen.
   */
  constraint: IConstraint;
}
