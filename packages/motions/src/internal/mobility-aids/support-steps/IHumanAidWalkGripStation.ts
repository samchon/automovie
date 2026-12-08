import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * Fit one grip per hand for a complete staged floor-aid trajectory.
 */
/**
 * One sampled instant of the aided walk: the aid's displayed floor frame and
 * the body's planned posture.
 */
export interface IHumanAidWalkGripStation {
  /**
   * The aid's world frame, metres.
   */
  frame: IAutoMovieRigidTransform;

  /**
   * The walker's posture at that instant.
   */
  body: IAutoMovieMotionHumanPosture;
}
