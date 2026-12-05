import type { ICrawlChainLeg } from "./ICrawlChainLeg";
import type { ICrawlChainPlanar } from "./ICrawlChainPlanar";

/**
 * The chain solved.
 */
export interface ICrawlChainShape extends ICrawlChainLeg {
  /**
   * The shoulder joints' middle.
   */
  shoulders: ICrawlChainPlanar;

  /**
   * The hip angle between the leg and the trunk, degrees.
   */
  hip: number;
}
