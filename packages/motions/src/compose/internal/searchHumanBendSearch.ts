import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBend } from "@automovie/interface";

import { motionHumanBendChain } from "./motionHumanBendChain";
import { motionHumanBendSweep } from "./motionHumanBendSweep";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendSearchCandidate } from "./IHumanBendSearchCandidate";
import type { IHumanBendSearchScore } from "./IHumanBendSearchScore";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";
import { humanBendSearchStrained } from "./humanBendSearchStrained";

/*
 * The search `solve` and `strain` share: prepares the chain, refuses a wrist
 * out of reach and returns the best candidate under a ranking.
 * Parameter props: The request.
 * Parameter rank: The ranking of a candidate, given the prepared chain; its
 * overshoot is positive wherever the candidate's is, so the swivels the
 * upper arm's range refuses are spared.
 * Returns: The candidate, or the reason there is none.
 */
export function searchHumanBendSearch(
  props: IAutoMovieMotionHumanBend.ISolve,
  rank: (
    chain: IHumanBendChain,
  ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
): IHumanBendSearchCandidate | string {
  return prepareHumanBendSearch(props)(props, rank);
}

/*
 * Prepare one unchanged body's trunk/side for actual differently ranked
 * sweeps.
 */
function prepareHumanBendSearch(
  props: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "posture" | "trunk" | "side">,
): (
  goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
  rank: (
    chain: IHumanBendChain,
  ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
) => IHumanBendSearchCandidate | string {
  const chain: IHumanBendChain | null = motionHumanBendChain(
    props.body,
    props.trunk ?? prepareHumanBendTrunk(props.body, props.posture),
    props.side,
  );
  const neutral: IHumanBendSearchAngles | null = props.body.hanging[props.side];
  return (
    goal: Pick<IAutoMovieMotionHumanBend.ISolve, "point" | "rotation">,
    rank: (
      chain: IHumanBendChain,
    ) => (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore,
  ): IHumanBendSearchCandidate | string => {
    if (chain === null || neutral === null) return "the rig has no arm chain";
    const distance: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(goal.point, chain.shoulder),
    );
    if (distance > chain.span)
      return `the wrist is ${distance.toFixed(3)} m from the shoulder and the arm is ${chain.span.toFixed(3)} m long`;
    const ranking: (candidate: IHumanBendSearchCandidate) => IHumanBendSearchScore = rank(chain);
    return (
      motionHumanBendSweep(
        chain,
        props.body,
        props.side,
        goal.point,
        goal.rotation,
        neutral,
        ranking,
        undefined,
        ranking === humanBendSearchStrained,
      )?.candidate ?? "the arm chain is degenerate"
    );
  };
}
