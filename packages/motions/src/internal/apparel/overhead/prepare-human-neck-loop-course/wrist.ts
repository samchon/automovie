import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../../../authoring/AutoMovieMotionHumanFrame";

/** Read the wrist already carrying the prop, in world space. */
export function wrist(context: IAutoMovieMotionHumanActionContext, side: AutoMovieHumanSide): IAutoMovieRigidTransform {
  return AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: `${side}Hand` },
  })(0);
}
