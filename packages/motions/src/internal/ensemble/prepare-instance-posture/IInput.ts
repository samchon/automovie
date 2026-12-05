import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { ITemplate as IPrepareInstancePostureTemplate } from "./ITemplate";

/**
 * The placed member and the clock on which it reads the template.
 */
export interface IInput<Body extends object> {
  /**
   * Template subject id, used in a refusal.
   */
  name: string;

  /**
   * Template member to copy.
   */
  template: IPrepareInstancePostureTemplate<Body>;

  /**
   * This member's body identity.
   */
  body: Body;

  /**
   * This member's entering world origin and heading.
   */
  entered: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">;

  /**
   * The instance's zero on the film clock, seconds.
   */
  start: number;

  /**
   * The end of the instance on its own clock, seconds.
   */
  end: number;

  /**
   * How far before the instance's clock to read, seconds.
   */
  lag: number;

  /**
   * Maximum heading drift over the template span, degrees.
   */
  turnLimit: number;

  /**
   * Rate used to check the template's displayed heading, frames per second.
   */
  rate: number;
}
