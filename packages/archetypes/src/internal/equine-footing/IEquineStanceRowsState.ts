import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/*
 * The rows of the stance: for each response, the whole-body pose at each share
 * of its performance.
 *
 * A row's share runs from 0 at its entry to 1 at its hold. A response that
 * returns plays the same shares back through its exit; a step aside goes on
 * from 1 to 2 through its exit, settling its weight over the hooves it stepped
 * to. Before a hoof leaves the floor the trunk first carries the proxy centre
 * of mass inside the triangle of the hooves that stay
 * (`EquineStanceSupport.transfer`), and a rear or a buck first lowers the
 * haunches or the forehand onto the supports that stay; the released limb then
 * folds from where it was released, so the pose is continuous there.
 */
/**
 * Where the stance stands: the trunk's motion and the four hoof anchors.
 */
export interface IEquineStanceRowsState {
  /**
   * The trunk's motion.
   */
  trunk: AutoMovieArchetypeFrame.IMotion;

  /**
   * Each hoof's terminal endpoint.
   */
  anchors: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IAutoMovieVector3>
  >;
}
