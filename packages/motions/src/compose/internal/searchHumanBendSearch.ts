import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { motionHumanBendChain } from "./motionHumanBendChain";
import { motionHumanBendSweep } from "./motionHumanBendSweep";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";
import { humanBendSearchStrained } from "./humanBendSearchStrained";

/*
 * Prepare the search `solve` and `strain` share, on one body's arm.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The stage of a posture, or its trunk, which prepares the chain. Its
 * reader takes the wrist's place, the hand's rotation and the ranking of a
 * candidate, given the prepared chain, whose overshoot is positive wherever
 * the candidate's is, so the swivels the upper arm's range refuses are spared;
 * it gives the best candidate, or the reason there is none (no arm chain, a
 * wrist out of reach).
 */
export function prepareSearchHumanBendSearch(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  posture: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
) => (
  goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
  rank: (
    chain: IHumanBendChain,
  ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
) => IHumanBendSearchCandidate | string {
  const trunked: (
    posture: IAutoMovieMotionHumanBend.ISolve["posture"],
  ) => IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(body);
  const left: boolean = side === "left";
  return (
    placed: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "trunk">,
  ) => {
    const chain: IHumanBendChain | null = motionHumanBendChain(
      body,
      placed.trunk ?? trunked(placed.posture),
      side,
    );
    const neutral: IHumanBendSearchAngles | null = left
      ? body.hanging.left
      : body.hanging.right;
    return (
      goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
      rank: (
        chain: IHumanBendChain,
      ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
    ): IHumanBendSearchCandidate | string => {
      if (chain === null || neutral === null)
        return "the rig has no arm chain";
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(goal.point, chain.shoulder),
      );
      if (distance > chain.span)
        return `the wrist is ${distance.toFixed(3)} m from the shoulder and the arm is ${chain.span.toFixed(3)} m long`;
      const ranking: (
        candidate: IHumanBendSearchCandidate,
      ) => IHumanBendSearchScore = rank(chain);
      return (
        motionHumanBendSweep(
          chain,
          body,
          side,
          goal.point,
          goal.rotation,
          neutral,
          ranking,
          undefined,
          ranking === humanBendSearchStrained,
        )?.candidate ?? "the arm chain is degenerate"
      );
    };
  };
}
