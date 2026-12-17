import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCorePhysicalSpanPose } from "../../physics/dynamics/AutoMovieCorePhysicalSpanPose";
import { preparePhysicalSpanPoseEntry } from "./preparePhysicalSpanPoseEntry";
import { preparePhysicalSpanPoseHandable } from "./preparePhysicalSpanPoseHandable";

export function preparePhysicalSpanPosePlay(
  bound: Pick<IAutoMovieCorePhysicalBinding, "ids" | "bones" | "spans" | "segments">,
  body: AutoMovieCorePhysicalSpanPose.IBody,
): (
  state: IAutoMoviePhysicalRecoveryState | undefined,
  t: number,
) =>
  | AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
  | undefined {
  const at: number = bound.ids.indexOf(body.id);
  const handable: () => boolean = preparePhysicalSpanPoseHandable(
    bound,
    body,
    at,
  );
  return (
    state: IAutoMoviePhysicalRecoveryState | undefined,
    t: number,
  ):
    | AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample
    | undefined => {
    const recorded: IAutoMoviePhysicalRecoveryState["span"] = state?.span;
    if (!recorded || t <= recorded.time) return undefined;
    let held = bound.spans[at];
    if (held?.input !== recorded) {
      held = preparePhysicalSpanPoseEntry(recorded);
      bound.spans[at] = held;
    }
    if (held.handed || t >= held.span.end) return undefined;
    if (!held.started) {
      if (!handable()) return undefined;
      held.started = true;
    }
    if (held.played?.time !== t)
      held.played = { time: t, sample: held.span.sample(t) };
    return held.played.sample;
  };
}
