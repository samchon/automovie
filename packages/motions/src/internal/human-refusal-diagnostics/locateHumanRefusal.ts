import type { IAutoMovieMotionHumanRefusal } from "@automovie/interface";

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Fill only missing place fields and preserve the identity of a fully located refusal. */
export function locateHumanRefusal(
  refusal: IAutoMovieMotionHumanRefusal,
  where: IAutoMovieMotionHumanRefusal.IWhere,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): IAutoMovieMotionHumanRefusal {
  if (refusal.performer !== "" && refusal.act !== "" && refusal.instance !== 0)
    return refusal;
  return new Refusal({
    ...(refusal.structural === true ? { structural: true } : {}),
    kind: refusal.kind,
    performer: refusal.performer === "" ? where.performer : refusal.performer,
    act: refusal.act === "" ? where.act : refusal.act,
    instance: refusal.instance === 0 ? where.instance : refusal.instance,
    ...(refusal.group === undefined ? {} : { group: refusal.group }),
    axis: refusal.axis,
    value: refusal.value,
    feasible: refusal.feasible,
    reason: refusal.reason,
    fix: refusal.fix,
  });
}
