import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanWalkFoot,
} from "@automovie/interface";

import type { IWalkReachPelvis } from "./IWalkReachPelvis";
import type { IWalkReachTurnBand } from "./IWalkReachTurnBand";
import { walkReachTurnBand as band } from "./walkReachTurnBand";
import { walkReachTurnBetween as between } from "./walkReachTurnBetween";

/**
 * Read the pelvis heading and stance pivots before any root or hip placement.
 * Parameter planned: The unconstrained heading, degrees.
 * Parameter feet: Each actual scheduled foot and its swing share.
 * Returns: The same heading and toe-pad pivots used by pelvis, in degrees.
 */
export function walkReachTurn(
  planned: number,
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanWalkFoot.IScheduled>
  >,
): Pick<IWalkReachPelvis, "yaw" | "pivots"> {
  const left: IWalkReachTurnBand | undefined = band(planned, feet.left);
  const right: IWalkReachTurnBand | undefined = band(planned, feet.right);
  return {
    yaw: between(planned, left, right),
    pivots: { left: left?.pivot ?? 0, right: right?.pivot ?? 0 },
  };
}
