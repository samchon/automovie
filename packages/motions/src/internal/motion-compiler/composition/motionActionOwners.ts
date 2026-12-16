import type { IAutoMovieMotionError, IAutoMovieMotionHumanAuthoring, IAutoMovieResult } from "@automovie/interface";
import { requestPickUp } from "./requestPickUp";
import { custodyPreparePutDown } from "../../custody/custodyPreparePutDown";
import { custodyPreparePutDownAperture } from "../../custody/custodyPreparePutDownAperture";
import { prepareHumanKissAction } from "../../kiss/prepareHumanKissAction";
import type { IMotionActionRequests } from "./IMotionActionRequests";
import { requestBearing } from "./requestBearing";
import { requestBorne } from "./requestBorne";
import { requestTouch } from "./requestTouch";

/** Native producers of a resolved phase clock, supporting part and ordered layers. */
export const motionActionOwners: {
  readonly [K in keyof IMotionActionRequests]: {
    readonly prepare: (
      context: IMotionActionRequests[K][0],
      options: IMotionActionRequests[K][1],
    ) => IAutoMovieResult<IAutoMovieMotionHumanAuthoring.IPrepareResult, IAutoMovieMotionError, null>;
    readonly interrupts: IMotionActionRequests[K][1]["interrupts"] extends undefined ? "source" : "binding";
    readonly decisive?: "source";
  };
} = {
  pickUp: { prepare: requestPickUp, interrupts: "binding", decisive: "source" },
  putDown: { prepare: custodyPreparePutDown, interrupts: "binding", decisive: "source" },
  putDownAperture: { prepare: custodyPreparePutDownAperture, interrupts: "binding", decisive: "source" },
  touch: { prepare: requestTouch, interrupts: "source", decisive: "source" },
  kiss: { prepare: prepareHumanKissAction, interrupts: "source", decisive: "source" },
  bearing: { prepare: requestBearing, interrupts: "binding" },
  borne: { prepare: requestBorne, interrupts: "binding" },
};
