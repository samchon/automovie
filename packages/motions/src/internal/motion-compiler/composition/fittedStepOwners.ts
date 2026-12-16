import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBinding } from "@automovie/interface";

import { fitMotionRopeTraverse } from "./fitMotionRopeTraverse";
import { fitMotionSeatedRide } from "./fitMotionSeatedRide";
import { fitMotionCarEntry } from "./fitMotionCarEntry";
import { fitMotionOperate } from "./fitMotionOperate";
import { fitMotionSit } from "./fitMotionSit";
import { fitMotionSeatTransition } from "./fitMotionSeatTransition";
import { fitMotionCrawl } from "./fitMotionCrawl";
import { fitMotionWalk } from "./fitMotionWalk";
import { fitMotionDock } from "./fitMotionDock";
import { fitMotionApproach } from "./fitMotionApproach";
import { fitMotionLocomote } from "./fitMotionLocomote";
import { fitMotionSupport } from "./fitMotionSupport";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind an admitted fit to the common composer at its native warning and refusal boundary. */
export const fittedStepOwners: {
  [Kind in keyof IFittedStepRequests]: (
    compose: IHumanCompositionPlan<string, never>["prepare"],
    context: IAutoMovieMotionHumanActionContext,
    request: IFittedStepRequests[Kind],
    cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
  ) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]>;
} = {
  ropeTraverse: fitMotionRopeTraverse,
  seatedRide: fitMotionSeatedRide,
  carEntry: fitMotionCarEntry,
  operate: fitMotionOperate,
  sit: fitMotionSit,
  seatTransition: fitMotionSeatTransition,
  crawl: fitMotionCrawl,
  walk: fitMotionWalk,
  dock: fitMotionDock,
  approach: fitMotionApproach,
  locomote: fitMotionLocomote,
  support: fitMotionSupport,
};
