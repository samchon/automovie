import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IPads } from "./IPads";
import { prepareHumanGripChain } from "../../grasp/prepareHumanGripChain";
import { prepareOpposes } from "./prepareOpposes";

/** The opposition at the wider pad of the two digits, a chain's refusal held
 * until the descent has ended. */
export function prepareOpposed(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (at: IPads, between: IAutoMovieVector3) => boolean {
  try {
    const chainOf: ReturnType<typeof prepareHumanGripChain> =
      prepareHumanGripChain(body, side);
    return prepareOpposes(
      Math.max(chainOf("Thumb").radii[2], chainOf("Index").radii[2]),
    );
  } catch (refused) {
    return (): boolean => {
      throw refused;
    };
  }
}
