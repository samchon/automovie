import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBend, IAutoMovieSwivelNear } from "@automovie/interface";

import { motionHumanBendChain } from "./motionHumanBendChain";
import { motionHumanBendSweep } from "./motionHumanBendSweep";
import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import { humanBendSearchStrained } from "./humanBendSearchStrained";
import type { IHumanBendSearchContinued } from "./IHumanBendSearchContinued";

/*
 * `AutoMovieMotionHumanBend.solve`'s search with the seed it was chosen at,
 * on one request's trunk prepared once: cold, or continued from a nearby
 * solve's seed; legality first, then the least strain.
 * Parameter props: The request; its `fallback` is not read.
 * Returns: The search of the request, given the seed of a nearby solve of the
 * same arm to continue (`IAutoMovieSwivelNear`) or none to sweep every
 * swivel: the candidate and its swivel and bend branch, or the reason there
 * is none.
 */
export function humanBendSearchContinued(
  props: Pick<IAutoMovieMotionHumanBend.ISolve, "body" | "posture" | "side" | "point" | "rotation">,
): (near?: IAutoMovieSwivelNear) => IHumanBendSearchContinued | string {
  const chain: IHumanBendChain | null = motionHumanBendChain(
    props.body,
    prepareHumanBendTrunk(props.body, props.posture),
    props.side,
  );
  const neutral: IHumanBendSearchAngles | null = props.body.hanging[props.side];
  return (near?: IAutoMovieSwivelNear): IHumanBendSearchContinued | string => {
    if (chain === null || neutral === null) return "the rig has no arm chain";
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(props.point, chain.shoulder),
      ) > chain.span
    )
      return "the wrist is beyond the arm's span";
    return (
      motionHumanBendSweep(
        chain,
        props.body,
        props.side,
        props.point,
        props.rotation,
        neutral,
        humanBendSearchStrained,
        near,
        true,
      ) ?? "the arm chain is degenerate"
    );
  };
}
