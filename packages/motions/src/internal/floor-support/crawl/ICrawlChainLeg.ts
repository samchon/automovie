import type { ICrawlChainPlanar } from "./ICrawlChainPlanar";

/**
 * The leg of the chain.
 */
export interface ICrawlChainLeg {
  /**
   * The leg's elevation over the floor toward the hands, degrees; 90 upright.
   */
  lam: number;

  /**
   * The heel's lift about the ball, degrees.
   */
  heel: number;

  /**
   * The ankles' middle.
   */
  ankle: ICrawlChainPlanar;

  /**
   * The hip joints' middle.
   */
  hips: ICrawlChainPlanar;
}
