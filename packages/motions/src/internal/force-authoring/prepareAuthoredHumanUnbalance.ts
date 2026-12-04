import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanForceExchangeStance } from "../force-exchange/IHumanForceExchangeStance";
import { prepareHumanForceExchangePartner } from "../force-exchange/prepareHumanForceExchangePartner";
import { prepareHumanForceExchangeEdge } from "../force-exchange/prepareHumanForceExchangeEdge";
import { normalizeHumanHorizontalPull } from "./normalizeHumanHorizontalPull";
import { prepareAuthoredHumanPull } from "./prepareAuthoredHumanPull";
import { solveHumanForceBreakingLoad } from "./solveHumanForceBreakingLoad";

/**
 * The pull that breaks a partner's base at a declared instant (kuzushi):
 * `pull` with the force `F = e M ω² / (e^{ωT} - 1)`, read from the
 * partner's mass, pendulum and base where the performance places the
 * partner at `from`, and `T` the time from `from` to `until`.
 *
 * Refuses with `parameter` (axis `until`) for a break at or before the
 * start, (axis `edge`) when the partner's centre already lies outside its
 * base along the pull, and as `pull` refuses. Skill and seed change
 * nothing.
 *
 * @param context The puller's context.
 * @param props The phases, the partner, the grips, the puller's frame, the
 *   direction and the window.
 * @returns The part: the puller's lean, then the pull's forces.
 */
export function prepareAuthoredHumanUnbalance<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanForce.IUnbalance<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (end <= start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "until",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the base breaks at ${end.toFixed(3)} s, not after the pull starts at ${start.toFixed(3)} s`,
      fix: "name a break instant after the start",
    });
  const direction: IAutoMovieVector3 = normalizeHumanHorizontalPull(props.direction);
  const partner: IHumanForceExchangeStance = prepareHumanForceExchangePartner(
    context.performer(props.subject),
  )(context.offset + start);
  return prepareAuthoredHumanPull(context, {
    phases: props.phases,
    subject: props.subject,
    sites: props.sites,
    at: props.at,
    direction,
    force: solveHumanForceBreakingLoad({
      mass: partner.model.mass,
      frequency: partner.frequency,
      edge: prepareHumanForceExchangeEdge(
        partner.centre,
        partner.base,
      )(direction),
      duration: end - start,
    }),
    start: props.start,
    end: props.end,
  });
}
