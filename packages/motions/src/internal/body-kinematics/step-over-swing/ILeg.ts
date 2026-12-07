import type {
  AutoMovieHumanSide,
  AutoMovieHumanLimb,
} from "@automovie/interface";
import type { prepareResolveHumanPosture } from "../prepareResolveHumanPosture";
import type {
  prepareHumanFootSockets,
} from "../../foot-support/prepareHumanFootSockets";
import type { IHumanPoseBones } from "../IHumanPoseBones";
import type {
  IPlan as IStepOverPathPlan,
} from "../../foot-support/step-over-path/IPlan";

/** A swinging leg's timing and sole observation. */
export interface ILeg {
  side: AutoMovieHumanSide;
  start: number;
  end: number;
  limb: AutoMovieHumanLimb;
  landing: (t: number) => number;
  resolve: ReturnType<typeof prepareResolveHumanPosture>;
  sockets: ReturnType<typeof prepareHumanFootSockets>;
  observe: IHumanPoseBones;
  needed: IStepOverPathPlan["needed"][AutoMovieHumanSide];
}
