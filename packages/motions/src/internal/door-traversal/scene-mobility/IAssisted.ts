import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../chain/AutoMovieMotionHumanChainCore";

/**
 * An actor's chain and, with help, the helper's, which starts at film zero.
 */
export interface IAssisted<Chain extends AutoMovieMotionHumanChainCore> {
  actor: Chain;
  helper?: AutoMovieMotionHumanChain;
}
