import type {
  IAutoMovieMotionHumanOutput,
  IAutoMovieMotionPickUpBinding,
  IAutoMovieMotionPickUpLiftOutput,
} from "@automovie/interface";

import { gripWidth } from "../../grip/gripWidth";
import { planGrip } from "../../grip/planGrip";
import { HUMAN_SETTLEMENT_OBSERVERS } from "../../part-composition/HUMAN_SETTLEMENT_OBSERVERS";
import { preserveHumanSettlement } from "../../part-composition/preserveHumanSettlement";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { preparePickUp } from "../../pickup/preparePickUp";
import { compileMotionSummary } from "./compileMotionSummary";

const publish: ReturnType<typeof compileMotionSummary> =
  compileMotionSummary("tail", { family: "pickUp", overlay: true });

/** Fit and publish a reached pickup with the cut policy of this occurrence. */
export function bindPickUp(
  live: IAutoMovieMotionPickUpBinding["context"],
  params: IAutoMovieMotionPickUpBinding["context"]["params"],
  input: IAutoMovieMotionPickUpBinding,
  lift: IAutoMovieMotionPickUpLiftOutput["value"],
  fields?: Set<string>,
): IAutoMovieMotionHumanOutput["value"] {
  if (!lift.success) return lift;
  fields?.add("scene");
  // The preceding lift never enumerates the scene. A spread here would
  // invoke unrelated getters and drop the hidden settlement observer.
  const descriptors = Object.getOwnPropertyDescriptors(live);
  if (HUMAN_SETTLEMENT_OBSERVERS.has(live)) delete descriptors.settled;
  const context: IAutoMovieMotionPickUpBinding["context"] = preserveHumanSettlement(
    live,
    Object.create(Object.getPrototypeOf(live), {
      ...descriptors,
      params: { value: params, enumerable: true },
    }),
  );
  const source: ReturnType<typeof preparePickUp> = preparePickUp(
    context,
    gripWidth,
    planGrip,
    lift,
  );
  if (!source.success) return source;
  const { phases, base, parts, decisive } = source.value;
  fields?.add("interrupts");
  return withContactWarnings(
    publish(context, {
      summaries: [phases],
      parts: [base],
      tails: [parts],
      interrupts: input.interrupts,
      decisive,
    }),
    source,
  );
}
