import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanHandToFaceTask,
} from "@automovie/interface";

import { admitTask } from "../held-prop/hand-to-face/admitTask";
import { handToFace } from "../held-prop/handToFace";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { compileFaceGesture } from "./compileFaceGesture";
import { projectFaceTask } from "./projectFaceTask";

/**
 * Present an implied phone at the ear with the transport-paced task clock.
 * Admit the phone task without a prop, then publish the task's own
 * projection. The task admits the free acting hand.
 */
export function mimedHandToFacePhone(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandToFace.IParams>,
): ReturnType<typeof compileFaceGesture> {
  const { kind, prop, point, grasp, other } = context.params;
  const task: IAutoMovieMotionHumanHandToFaceTask = admitTask(kind);
  if (task.type !== "named" || task.name !== "phone")
    return refuseHumanMotion({
      kind: "parameter",
      axis: "kind",
      value: task.type === "named" ? task.name : task.type,
      reason: "this hand-to-face action requires the phone task",
      fix: "select the phone task",
    });
  if (
    prop !== undefined ||
    point !== undefined ||
    grasp !== undefined ||
    other !== undefined
  )
    return refuseHumanMotion({
      kind: "affordance",
      axis: "prop",
      value: prop ?? point ?? other ?? "grasp",
      reason: "the phone action uses an implied prop",
      fix: "omit the prop, point, grasp and support handle",
    });
  return compileFaceGesture(context, handToFace.plan(context), {
    family: handToFace.name,
    project: projectFaceTask,
  });
}
