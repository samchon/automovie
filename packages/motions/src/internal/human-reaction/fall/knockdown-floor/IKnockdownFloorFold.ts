import type { IAutoMovieMotionHumanJoints } from "@automovie/interface";

/*
 * The existing knockdown fold and its body's floor fit. The law owns the clock
 * and heading; this owner evaluates the clinical fold, its collision bounds and
 * the unchanged knee, arm and elbow bisections.
 */
/**
 * The trunk pitch and clinical joint angles at one phase sample.
 */
export interface IKnockdownFloorFold {
  /**
   * Trunk pitch, degrees.
   */
  pitch: number;
  /**
   * Clinical angle triples, degrees by bone.
   */
  joints: IAutoMovieMotionHumanJoints.Angles;
}
