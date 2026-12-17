import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { prepareTimedCrabWalk } from "../../floor-support/travel/prepareTimedCrabWalk";
import { prepareBaseRopeTraverse } from "../../jump-rope/prepareBaseRopeTraverse";
import { prepareStepDock } from "../../prepared-tracks/prepareStepDock";
import { prepareBaseSeatedRide } from "../../rider-placement/riding/prepareBaseSeatedRide";
import { upright } from "../../rope/rope-support/upright";
import { stepPrepareWalk } from "../../step/stepPrepareWalk";
import type { IFittedStepCuts } from "./IFittedStepCuts";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { compileFittedCourse } from "./compileFittedCourse";
import { fitMotionApproach } from "./fitMotionApproach";
import { fitMotionBarSwing } from "./fitMotionBarSwing";
import { fitMotionCarEntry } from "./fitMotionCarEntry";
import { fitMotionCatch } from "./fitMotionCatch";
import { fitMotionCrawl } from "./fitMotionCrawl";
import { fitMotionDrivenRide } from "./fitMotionDrivenRide";
import { fitMotionFall } from "./fitMotionFall";
import { fitMotionGetUp } from "./fitMotionGetUp";
import { fitMotionImmersed } from "./fitMotionImmersed";
import { fitMotionKneelTransition } from "./fitMotionKneelTransition";
import { fitMotionLocomote } from "./fitMotionLocomote";
import { fitMotionLogRoll } from "./fitMotionLogRoll";
import { fitMotionOperate } from "./fitMotionOperate";
import { fitMotionSeatTransition } from "./fitMotionSeatTransition";
import { fitMotionSit } from "./fitMotionSit";
import { fitMotionStanceDuration } from "./fitMotionStanceDuration";
import { fitMotionSupport } from "./fitMotionSupport";
import { fitMotionSurfaceSwim } from "./fitMotionSurfaceSwim";
import { fitMotionTyping } from "./fitMotionTyping";

/** Bind an admitted fit to the common composer at its native warning and refusal boundary. */
export const fittedStepOwners: {
  readonly [Kind in keyof IFittedStepRequests]: {
    readonly timing: "prepared" | "supported";
    readonly tail?: "prepared";
    readonly overlay?: "carrier";
    readonly fit: (
      compose: IHumanCompositionPlan<string, never>["prepare"],
      context: IAutoMovieMotionHumanActionContext,
      request: IFittedStepRequests[Kind],
      cuts: IFittedStepCuts<Kind>,
    ) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]>;
  };
} = {
  kneelTransition: { fit: fitMotionKneelTransition, timing: "prepared" },
  typing: { fit: fitMotionTyping, timing: "prepared" },
  crabWalk: {
    fit: compileFittedCourse((
      context: IAutoMovieMotionHumanActionContext,
      request: IFittedStepRequests["crabWalk"],
    ): ReturnType<typeof prepareTimedCrabWalk> => prepareTimedCrabWalk(context, request.props, request.timing)),
    timing: "prepared",
  },
  immersed: { fit: fitMotionImmersed, timing: "prepared" },
  logRoll: { fit: fitMotionLogRoll, timing: "prepared", tail: "prepared" },
  barSwing: { fit: fitMotionBarSwing, timing: "supported" },
  stanceDuration: { fit: fitMotionStanceDuration, timing: "prepared" },
  getUp: { fit: fitMotionGetUp, timing: "prepared" },
  drivenRide: { fit: fitMotionDrivenRide, timing: "prepared", tail: "prepared" },
  catch: { fit: fitMotionCatch, timing: "prepared", tail: "prepared", overlay: "carrier" },
  surfaceSwim: { fit: fitMotionSurfaceSwim, timing: "prepared" },
  fall: { fit: fitMotionFall, timing: "prepared" },
  ropeTraverse: { fit: compileFittedCourse(prepareBaseRopeTraverse), timing: "prepared" },
  ropeUpright: { fit: compileFittedCourse(upright), timing: "prepared" },
  seatedRide: { fit: compileFittedCourse(prepareBaseSeatedRide), timing: "prepared" },
  carEntry: { fit: fitMotionCarEntry, timing: "prepared" },
  operate: { fit: fitMotionOperate, timing: "supported" },
  sit: { fit: fitMotionSit, timing: "prepared" },
  seatTransition: { fit: fitMotionSeatTransition, timing: "prepared" },
  crawl: { fit: fitMotionCrawl, timing: "prepared" },
  walk: { fit: compileFittedCourse(stepPrepareWalk), timing: "supported" },
  dock: { fit: compileFittedCourse(prepareStepDock<string>), timing: "prepared" },
  approach: { fit: fitMotionApproach, timing: "supported" },
  locomote: { fit: fitMotionLocomote, timing: "prepared" },
  support: { fit: fitMotionSupport, timing: "prepared" },
};
