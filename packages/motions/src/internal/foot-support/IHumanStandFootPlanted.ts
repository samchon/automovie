import type { IAutoMovieMotionHumanFoot } from "@automovie/interface";

/**
 * A foot that keeps its entry plant and rolls flat about its bearing socket.
 */
export interface IHumanStandFootPlanted {
  type: "planted";

  /**
   * The bearing socket and its fixed floor point, world metres.
   */
  pivot: IAutoMovieMotionHumanFoot.ISocket;

  /**
   * The heading the sole keeps, degrees.
   */
  heading: number;

  /**
   * The entry's pitch, degrees, settling to 0.
   */
  pitch: number;

  /**
   * The entry's roll, degrees, settling to 0.
   */
  roll: number;

  /**
   * The entry's toe flexion, degrees, settling to 0.
   */
  toes: number;
}
