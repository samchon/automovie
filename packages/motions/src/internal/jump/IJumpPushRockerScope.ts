import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJumpPushPush } from "./IJumpPushPush";

/*
 * What a jump push's rocker reads and what it is.
 */

/**
 * What a jump push builds its rocker from.
 */
export interface IJumpPushRockerScope {
  /**
   * The body.
   */
  body: IAutoMovieMotionHumanBody;

  /**
   * The foot that pushes off.
   */
  takeoff: AutoMovieHumanSide;

  /**
   * The take-off foot's heel, world metres.
   */
  heel: IAutoMovieVector3;

  /**
   * The take-off foot's toes' joint once flat, world metres.
   */
  ball: IAutoMovieVector3;

  /**
   * The take-off foot's heading, degrees.
   */
  supportHeading: number;

  /**
   * The take-off foot's pitch as entered, degrees; positive with the toes up.
   */
  supportPitch: number;

  /**
   * The push-off's seconds.
   */
  P: number;

  /**
   * The take-off foot's entered pitch rate, degrees per second.
   */
  rolling: number;

  /**
   * The push's phase sampler (`jumpPush.IPush.sample`).
   */
  sample: IJumpPushPush["sample"];

  /**
   * The shortest carry whose carried-rate term is evaluated, seconds.
   */
  CARRY: number;
}
