import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJump,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJumpEndpointsEnds } from "./IJumpEndpointsEnds";
import type { IJumpLandingLanding } from "./IJumpLandingLanding";
import type { IJumpStateState } from "./IJumpStateState";

/*
 * What a jump's capture reads and what it gives.
 */

/**
 * What a jump plan solves its flight from.
 */
export interface IJumpCaptureScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The body's mass model.
   */
  model: IAutoMovieResolveCenterOfMass.IModel;

  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams>;

  /**
   * The hip height, metres.
   */
  l: number;

  /**
   * The landing surface's height, metres.
   */
  rise: number;

  /**
   * The landing's heading, degrees.
   */
  landingHeading: number;

  /**
   * The landing's places, by how far behind the footprints' middle the root
   * touches down, metres.
   */
  landing: (back: number) => IJumpLandingLanding;

  /**
   * The endpoints' reader, at the unlowered touchdown root.
   */
  endpoints: (rootL: IAutoMovieVector3) => IJumpEndpointsEnds;

  /**
   * The achieved take-off state.
   */
  startState: IJumpStateState;

  /**
   * The achieved touchdown state.
   */
  endState: IJumpStateState;
}
