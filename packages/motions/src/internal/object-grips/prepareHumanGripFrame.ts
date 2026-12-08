import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { bindHumanGripFrame } from "./bindHumanGripFrame";

/** Read a selected grip attachment from the resolved pose. */
export function prepareHumanGripFrame(
  body: IAutoMovieMotionHumanBody,
  grip: IAutoMovieMotionHumanObject.IGrip,
): (bones: IAutoMovieResolvedBones) => IAutoMovieRigidTransform {
  return bindHumanGripFrame(body, grip).frame;
}
