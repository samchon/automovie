import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The geometry of sitting and rising with two crutches held in one hand : the
 * crutches' grip and tip, a crutch's frame tilted with its tip on the floor, a
 * carried crutch's lifted path, a hand's grip socket, and a crutch's offset in
 * the grip frame of the hand that holds it.
 *
 * A crutch stands on its tip, its shaft along its own `+Y`; the grip lies
 * `length` above the tip.
 */
/**
 * A crutch's grip and tip in its own frame.
 */
export interface ICrutchContacts {
  /**
   * The grip, in the crutch's frame, metres.
   */
  grip: IAutoMovieVector3;

  /**
   * The tip, in the crutch's frame, metres.
   */
  tip: IAutoMovieVector3;

  /**
   * The grip's distance from the tip, metres.
   */
  length: number;
}
