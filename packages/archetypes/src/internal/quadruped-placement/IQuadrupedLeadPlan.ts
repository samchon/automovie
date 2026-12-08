import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";

/**
 * One admitted collar/lead assembly, prepared without changing a model builder.
 */
export interface IQuadrupedLeadPlan {
  /**
   * Collar ends, metres in the model frame.
   */
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;

  /**
   * The collar's fixed local material surrounding the open neck passage.
   */
  collar: readonly AutoMovieArchetypeConvexCell.ICell[];

  /**
   * Straight lead endpoints, metres.
   */
  attached: IAutoMovieVector3;
  end: IAutoMovieVector3;

  /**
   * Authored lead radius and length, metres.
   */
  radius: number;
  length: number;

  /**
   * Lead diameter, metres, read as grip width from the rein affordance.
   */
  aperture: number;

  /**
   * Midpoint grasp of that same real lead.
   */
  frame: IAutoMovieTransform;
}
