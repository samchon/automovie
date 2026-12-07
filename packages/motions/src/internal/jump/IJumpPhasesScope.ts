import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanStandUpright,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJumpEndpointsEnds } from "./IJumpEndpointsEnds";
import type { IJumpFlightFlight } from "./IJumpFlightFlight";
import type { IJumpLandingLanding } from "./IJumpLandingLanding";
import type { IJumpPushProps } from "./IJumpPushProps";

/*
 * What a jump's phases read.
 */

/**
 * What a jump plan builds its phases from.
 */
export interface IJumpPhasesScope {
  /**
   * The action's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams>;

  /**
   * The push-off duration, seconds (`jump.PUSH`).
   */
  PUSH: number;

  /**
   * The landing absorption duration, seconds (`jump.ABSORB`).
   */
  ABSORB: number;

  /**
   * The rise to standing, seconds (`jump.RISE`).
   */
  RISE: number;

  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The body's mass model.
   */
  model: IAutoMovieResolveCenterOfMass.IModel;

  /**
   * The action's entry.
   */
  entry: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams>["entry"];

  /**
   * The entry root.
   */
  root0: IAutoMovieVector3;

  /**
   * The entry root's velocity.
   */
  v0: IAutoMovieVector3;

  /**
   * The take-off foot.
   */
  takeoff: AutoMovieHumanSide;

  /**
   * The reaching foot.
   */
  reaching: AutoMovieHumanSide;

  /**
   * The take-off foot's entry placement.
   */
  support: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The take-off foot's heading, degrees.
   */
  supportHeading: number;

  /**
   * The take-off foot's pitch, degrees.
   */
  supportPitch: number;

  /**
   * The take-off foot's heel.
   */
  heel: IAutoMovieVector3;

  /**
   * The take-off foot's ball.
   */
  ball: IAutoMovieVector3;

  /**
   * The upright stand's alignment.
   */
  upright: IAutoMovieMotionHumanStandUpright.IAlignment;

  /**
   * The jump's heading, degrees.
   */
  heading: number;

  /**
   * The withdrawn free ankle in the body frame.
   */
  tuck: IAutoMovieVector3;

  /**
   * The knee planes at take-off.
   */
  knee: IJumpPushProps["knee"];

  /**
   * The take-off root.
   */
  rootT: IAutoMovieVector3;

  /**
   * Each foot's landing footprint.
   */
  landing: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

  /**
   * The knee planes at landing.
   */
  landingKnee: IJumpPushProps["knee"];

  /**
   * Each landing footprint's heading, degrees.
   */
  landingYaw: Record<AutoMovieHumanSide, number>;

  /**
   * Each landing foot's contact offset.
   */
  landingContact: Record<AutoMovieHumanSide, IAutoMovieVector3>;

  /**
   * The landing's heading, degrees.
   */
  landingHeading: number;

  /**
   * The turn from the take-off heading to the landing's, degrees.
   */
  headingChange: number;

  /**
   * The landing surface's height, metres.
   */
  rise: number;

  /**
   * The standing root.
   */
  rootS: IAutoMovieVector3;

  /**
   * The centre of mass at take-off.
   */
  comT: IAutoMovieVector3;

  /**
   * The caught landing.
   */
  caught: IJumpLandingLanding;

  /**
   * The endpoints to the caught landing.
   */
  caughtEnds: IJumpEndpointsEnds;

  /**
   * The centre of mass at the caught touchdown.
   */
  caughtCentre: IAutoMovieVector3;

  /**
   * The vertical take-off speed, metres a second.
   */
  vy: IJumpFlightFlight["vy"];

  /**
   * The flight's time, seconds.
   */
  T: IJumpFlightFlight["T"];

  /**
   * The centre's launch velocity.
   */
  launch: IJumpFlightFlight["launch"];

  /**
   * The centre's landing velocity.
   */
  land: IJumpFlightFlight["land"];
}
