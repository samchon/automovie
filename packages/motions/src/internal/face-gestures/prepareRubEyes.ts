import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { handToFace } from "../held-prop/handToFace";
import { compileFaceGesture } from "./compileFaceGesture";
import { projectFaceTask } from "./projectFaceTask";

/** Rub across the nose bridge twice, then hold and release the fingertip. */
export function prepareRubEyes(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof compileFaceGesture> {
  const task = handToFace.plan({
    ...context,
    params: {
      kind: {
        type: "row",
        row: {
          region: "noseBridge",
          effector: { surface: "indexTip", shape: "point" },
          kind: "rub",
          count: 2,
          hold: 0.2,
          tangent: "across",
          head: 10,
          at: "atEyes",
        },
      },
    },
  });
  return compileFaceGesture(context, task, { project: projectFaceTask });
}
