import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";

/**
 * Wheel a bicycle by hand: walk or run beside it while the scene rolls it along
 * its own course, as a triathlete does between the rack and the mount line. The
 * athlete walks it as a bicycle is walked, with two hands: the walking side's
 * hand on that side's handlebar grip and the hand nearer the bicycle on its
 * saddle, the body beside the frame's middle. The bicycle's course owns its
 * path, speed, stops and wheel roll; the athlete keeps that station beside it
 * and steps with it.
 */
export interface IAutoMovieMotionHumanBikeGuide {
  /** Subject id of the bicycle. */
  on: string;

  /**
   * The side of the bicycle the athlete walks on, whose hand holds that side's
   * grip; left when absent.
   */
  side?: AutoMovieHumanSide;

  /**
   * Duration in seconds, positive: the span of the bicycle's course to walk
   * beside.
   */
  duration: number;
}
