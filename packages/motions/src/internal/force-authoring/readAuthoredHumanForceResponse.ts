import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanForce } from "@automovie/interface";
import type { IHumanForceExchangeAnswer } from "../force-exchange/IHumanForceExchangeAnswer";
import { prepareHumanForceExchangeAnswer } from "../force-exchange/prepareHumanForceExchangeAnswer";
import type { IHumanForceExchangeThrow } from "../force-exchange/IHumanForceExchangeThrow";
import { prepareHumanForceExchangeThrown } from "../force-exchange/prepareHumanForceExchangeThrown";

/**
 * A pulled body's answer read before it is planned, so a law sizes its
 * phases on the mechanics: the outcome, the pull's onset, when the
 * counter-lean is full, when the base breaks and, with a fulcrum, when the
 * thrown body leaves it and lands; seconds since `from`.
 *
 * Use it to author the phases that `respond` and `pivot` then fill; it
 * plans nothing.
 *
 * Refuses as `respond` refuses the answer, and as `pivot` refuses the throw.
 * Skill and seed change nothing.
 *
 * @param context The pulled body's context.
 * @param props The answer's start, the stated outcome and the throw.
 * @returns The answer's instants.
 */
export function readAuthoredHumanForceResponse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IResponseProps,
): IAutoMovieMotionHumanForce.IResponse {
  const answered: IHumanForceExchangeAnswer = prepareHumanForceExchangeAnswer(
    context,
    props.start,
    props.pivot === undefined ? props.outcome : "drawn",
  );
  const read: IAutoMovieMotionHumanForce.IResponse = {
    outcome: answered.outcome,
    start: answered.onset,
    ends: answered.onset + answered.span,
    braced: answered.braced,
    broken: answered.broken,
  };
  if (props.pivot === undefined) return read;
  const thrown: IHumanForceExchangeThrow = prepareHumanForceExchangeThrown(
    context,
    answered,
    props.pivot,
  );
  return {
    ...read,
    release: answered.broken + thrown.release,
    land: answered.broken + thrown.land,
  };
}
