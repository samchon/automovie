import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceResponse,
} from "@automovie/interface";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";


/**
 * The thrower and its fulcrum a throw names; refused when either is absent.
 */
export function fulcrum(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForceResponse.IParams>,
): IAutoMovieMotionHumanForce.IFulcrum {
  const by: string | undefined = context.params.partner;
  const region = context.params.fulcrum;
  if (by === undefined || region === undefined)
    throw createHumanMotionAbort({
      kind: "participant",
      axis: "fulcrum",
      value: region ?? null,
      reason:
        "a throw turns the body over the thrower's fulcrum, and no thrower and fulcrum region are named",
      fix: "name the thrower (partner) and the region of theirs the body turns over (fulcrum)",
    });
  return {
    by,
    fulcrum: region,
    ...(context.params.on === undefined ? {} : { on: context.params.on }),
  };
}
