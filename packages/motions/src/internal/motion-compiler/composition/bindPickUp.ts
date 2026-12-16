import type {
  IAutoMovieMotionHumanOutput,
  IAutoMovieMotionPickUpBinding,
  IAutoMovieMotionPickUpLiftOutput,
} from "@automovie/interface";

import { gripWidth } from "../../grip/gripWidth";
import { planGrip } from "../../grip/planGrip";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { preparePickUp } from "../../pickup/preparePickUp";
import { compileMotionSummary } from "./compileMotionSummary";

const publish: ReturnType<typeof compileMotionSummary> =
  compileMotionSummary("tail", { family: "pickUp", overlay: true });

/** Fit and publish a reached pickup with the cut policy of this occurrence. */
export function bindPickUp(
  context: IAutoMovieMotionPickUpBinding["context"],
  input: IAutoMovieMotionPickUpBinding,
  lift: IAutoMovieMotionPickUpLiftOutput["value"],
): IAutoMovieMotionHumanOutput["value"] {
  if (!lift.success) return lift;
  const source: ReturnType<typeof preparePickUp> = preparePickUp(context, gripWidth, planGrip, lift);
  if (!source.success) return source;
  const { phases, base, parts, decisive } = source.value;
  return withContactWarnings(publish(context, {
    summaries: [phases], parts: [base], tails: [parts], interrupts: input.interrupts, decisive,
  }), source);
}
