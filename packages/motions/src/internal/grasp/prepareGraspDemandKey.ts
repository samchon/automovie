import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import type { IGraspDemand } from "./IGraspDemand";
import { prepareGraspDemandFrames } from "./prepareGraspDemandFrames";
import { GRASP_TRIAL } from "./GRASP_TRIAL";

/** Bind the hand once and read each action's own tool, posture and frame. */
export function prepareGraspDemandKey(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (demand: IGraspDemand) => IAutoMovieMotionHumanGrasp.IKey {
  const frames: ReturnType<typeof prepareGraspDemandFrames> =
    prepareGraspDemandFrames(body, side);
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side);
  return (demand: IGraspDemand): IAutoMovieMotionHumanGrasp.IKey =>
    (Object.hasOwn(demand, GRASP_TRIAL) ? demand[GRASP_TRIAL]?.(body, side) : undefined) ??
    frames(demand, hang(demand.posture))(demand.frame);
}
