import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { handToFace } from "../held-prop/handToFace";
import { compileFaceGesture } from "./compileFaceGesture";
import { projectFaceTask } from "./projectFaceTask";

/**
 * Read the left wrist at `atWatch` and bring it back after the hold.
 * The task admits the free left hand before it plans the glance.
 */
export function checkWatch(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof compileFaceGesture> {
  const task = handToFace.plan({
    ...context,
    params: {
      hand: "left",
      kind: {
        type: "row",
        row: {
          region: null,
          effector: {
            surface: "wrist",
            shape: "relaxed",
            // The watch face lies on the back of the wrist.
            facing: "-palm",
            along: "fingers",
          },
          kind: "hold",
          count: 1,
          hold: 1.5,
          tangent: "across",
          head: 20,
          at: "atWatch",
        },
      },
    },
  });
  return compileFaceGesture(context, task, { project: projectFaceTask });
}
