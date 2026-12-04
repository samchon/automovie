import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";
import { motionHumanCrawl } from "./motionHumanCrawl";
import type { IHumanPlan } from "../../../compose/prepared/IHumanPlan";
import { prepareHumanPlan } from "../../../compose/prepared/prepareHumanPlan";
import { prepareInchwormCrawl } from "./prepareInchwormCrawl";

/** Prepare an inchworm or diagonal crawl on the selected gait's own clock. */
export function prepareHumanCrawl(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCrawl.IParams,
): IAutoMovieMotionHumanPreparedPart & { end: number } {
  const occurrence = { ...context, params: props };
  if (props.kind === "inchworm") return prepareInchwormCrawl(occurrence);
  const plan: IHumanPlan = motionHumanCrawl(occurrence);
  return { ...prepareHumanPlan(plan), end: plan.end };
}
