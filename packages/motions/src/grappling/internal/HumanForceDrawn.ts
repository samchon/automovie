import { AutoMovieMotionHumanForceExchange } from "../../authoring/AutoMovieMotionHumanForceExchange";

/*
 * The constant-pull inverted pendulum moved to the public owner
 * (`AutoMovieMotionHumanForceExchange.pendulum` and `drawn`). This path stays
 * only for the website's motion inventory until its lane repoints it; delete
 * it then.
 */
export namespace HumanForceDrawn {
  /*
   * A partner drawn by a constant pull from rest
   * (`AutoMovieMotionHumanForceExchange.pendulum`).
   */
  export const prepare: typeof AutoMovieMotionHumanForceExchange.pendulum =
    AutoMovieMotionHumanForceExchange.pendulum;

  /*
   * The pendulum's state at one second
   * (`AutoMovieMotionHumanForceExchange.drawn`).
   */
  export const sample: typeof AutoMovieMotionHumanForceExchange.drawn =
    AutoMovieMotionHumanForceExchange.drawn;
}
