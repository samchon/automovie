import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanBody,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendSearchAngles } from "./IHumanBendSearchAngles";
import type { IHumanBendSearchContinued } from "./IHumanBendSearchContinued";
import { humanBendSearchStrained } from "./humanBendSearchStrained";
import { prepareHumanBendChain } from "./prepareHumanBendChain";
import { prepareHumanBendSweep } from "./prepareHumanBendSweep";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";

/*
 * `AutoMovieMotionHumanBend.solve`'s search with the seed it was chosen at,
 * on one request's trunk prepared once: cold, or continued from a nearby
 * solve's seed; legality first, then the least strain.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The stage of one request; it returns the search of the request,
 * given the seed of a nearby solve of the same arm to continue
 * (`IAutoMovieSwivelNear`) or none to sweep every swivel: the candidate and its
 * swivel and bend branch, or the reason there is none.
 */
export function prepareHumanBendSearchContinued(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  request: Pick<IAutoMovieMotionHumanBend.ISolve, "posture" | "point" | "rotation">,
) => (near?: IAutoMovieSwivelNear) => IHumanBendSearchContinued | string {
  const neutral: IHumanBendSearchAngles | null = body.hanging[side];
  const trunkOf: ReturnType<typeof prepareHumanBendTrunk> =
    prepareHumanBendTrunk(body);
  const chainOf: ReturnType<typeof prepareHumanBendChain> =
    prepareHumanBendChain(body, side);
  return ({
    posture,
    point,
    rotation,
  }: Pick<
    IAutoMovieMotionHumanBend.ISolve,
    "posture" | "point" | "rotation"
  >): ((near?: IAutoMovieSwivelNear) => IHumanBendSearchContinued | string) => {
    const chain: IHumanBendChain | null = chainOf(trunkOf(posture));
    if (chain === null || neutral === null)
      return (): string => "the rig has no arm chain";
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(point, chain.shoulder),
      ) > chain.span
    )
      return (): string => "the wrist is beyond the arm's span";
    const sweep: ReturnType<typeof prepareHumanBendSweep> =
      prepareHumanBendSweep(chain, body, side, neutral, true);
    return (near?: IAutoMovieSwivelNear): IHumanBendSearchContinued | string =>
      sweep(point, rotation, humanBendSearchStrained, near) ??
      "the arm chain is degenerate";
  };
}
