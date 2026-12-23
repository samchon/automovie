import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieRigBend } from "./IAutoMovieRigBend";

/**
 * A chain of joints from a carrier to a site.
 *
 * A rig has as many ends as it states, and none is special.
 */
export interface IAutoMovieRigEnd {
  /** Id among the ends. */
  readonly id: string;

  /** The link at which the chain begins. */
  readonly from: string;

  /** The site at which it ends. The chain is the way between both in the tree. */
  readonly site: string;

  /** Where the site lies in the frame of `from` when nothing asks for it. */
  readonly rest: IAutoMovieRigidTransform;

  /**
   * What decides the freedom that a held site leaves in the chain. Absent, the
   * rest values of the joints decide.
   */
  readonly bend?: IAutoMovieRigBend;

  /**
   * Greatest number of contacts it can begin in a second. Absent, no limit is
   * stated and none is assumed.
   *
   * @exclusiveMinimum 0
   */
  readonly cadence?: number;
}
