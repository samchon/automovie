import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";
import { requestPickUp } from "./requestPickUp";
import { custodyPreparePutDown } from "../../custody/custodyPreparePutDown";
import { custodyPreparePutDownAperture } from "../../custody/custodyPreparePutDownAperture";
import { prepareHumanKissAction } from "../../kiss/prepareHumanKissAction";
import type { IMotionActionRequests } from "./IMotionActionRequests";
import type { IMotionActionSource } from "./IMotionActionSource";
import { requestBearing } from "./requestBearing";
import { requestBorne } from "./requestBorne";
import { requestSelectivePlacement } from "./requestSelectivePlacement";
import { requestSnowGlide } from "./requestSnowGlide";
import { requestTouch } from "./requestTouch";

/** Native producers of a resolved phase clock, supporting part and ordered layers. */
export const motionActionOwners: {
  readonly [K in keyof IMotionActionRequests]: {
    readonly prepare: (
      context: IMotionActionRequests[K][0],
      options: IMotionActionRequests[K][1],
    ) => IAutoMovieResult<IMotionActionSource, IAutoMovieMotionError, IMotionActionSource | null>;
    readonly interrupts: IMotionActionRequests[K][1]["interrupts"] extends undefined ? "source" : "binding";
    readonly decisive?: "source";
  };
} = {
  selectivePlacement: { prepare: requestSelectivePlacement, interrupts: "binding" },
  snowGlide: { prepare: requestSnowGlide, interrupts: "binding" },
  pickUp: { prepare: requestPickUp, interrupts: "binding", decisive: "source" },
  putDown: { prepare: custodyPreparePutDown, interrupts: "binding", decisive: "source" },
  putDownAperture: { prepare: custodyPreparePutDownAperture, interrupts: "binding", decisive: "source" },
  touch: { prepare: requestTouch, interrupts: "source", decisive: "source" },
  kiss: { prepare: prepareHumanKissAction, interrupts: "source", decisive: "source" },
  bearing: { prepare: requestBearing, interrupts: "binding" },
  borne: { prepare: requestBorne, interrupts: "binding" },
};
