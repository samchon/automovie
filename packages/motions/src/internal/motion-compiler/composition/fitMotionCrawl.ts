import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { prepareHumanCrawl } from "../../floor-support/crawl/prepareHumanCrawl";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { fitMotionDuration } from "./fitMotionDuration";

/** Bind the crawl result and its own clock to the admitted publication path. */
export function fitMotionCrawl(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["crawl"],
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof prepareHumanCrawl> = prepareHumanCrawl(
    context,
    request,
  );
  return fitMotionDuration<NonNullable<typeof fit.value>>(
    compose,
    context,
    "crawling",
    fit,
    (value: NonNullable<typeof fit.value>): number => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => ({
      base: value,
      interrupts: {},
      ...cuts,
      ...(fit.success && request.kind !== "inchworm" && { decisive: "down" }),
    }),
  );
}
