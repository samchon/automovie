import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * One straight tapered section of a grown limb, after growth and trimming. A limb of
 * several sections is as many branches, each from the end of the one before.
 */
export interface IAutoMoviePlantingBranch {
  /**
   * Stable branch identity: the address of the limb, which names all that bear it, and
   * from the limb's second section on `~` and the section's number.
   */
  id: string;

  /**
   * Id of the branch this one stands on, which is the section before it or one of the
   * limb that bears it, or `null` at the origin.
   */
  parent: string | null;

  /** How many limbs bear its limb, one after another; `0` at the origin. */
  level: number;

  /** Recipe-frame position of the base. */
  start: IAutoMovieVector3;

  /** Recipe-frame position of the tip, after growth and trimming. */
  end: IAutoMovieVector3;

  /** Radius in metres at the base. */
  radiusStart: number;

  /** Radius in metres at the tip. */
  radiusEnd: number;

  /** Whether the form that the growth is trimmed to cut this section short. */
  pruned: boolean;
}
