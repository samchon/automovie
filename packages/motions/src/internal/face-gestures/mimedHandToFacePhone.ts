import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanHandToFaceTask,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { admitTask } from "../held-prop/hand-to-face/admitTask";
import { handToFace } from "../held-prop/handToFace";
import { prepareHumanAuthoring } from "../part-composition/prepareHumanAuthoring";

/** Present an implied phone at the ear with the transport-paced task clock. */
export function mimedHandToFacePhone(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandToFace.IParams>,
): IAutoMovieMotionHumanPrepared {
  const { kind, hand, prop, point, grasp, other } = context.params;
  const task: IAutoMovieMotionHumanHandToFaceTask = admitTask(kind);
  if (task.type !== "named" || task.name !== "phone")
    throw new AutoMovieMotionHumanRefusal({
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
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: prop ?? point ?? other ?? "grasp",
      reason: "the phone action uses an implied prop",
      fix: "omit the prop, point, grasp and support handle",
    });
  const side: AutoMovieHumanSide = AutoMovieMotionHumanEntry.free(context, {
    side: AutoMovieMotionHumanDominance.hand(context, hand),
    axis: "hand",
  });
  const motion: IHumanPlan = {
    ...planHumanAction(handToFace.plan(context), context),
    hands: [side],
  };
  return prepareHumanAuthoring(context, {
    phases: { end: motion.end, events: () => [] },
    base: prepareHumanPlan(
      motion,
      context.carrier === undefined
        ? undefined
        : {
            name: handToFace.name,
            channels: [`${side}Arm`, `${side}Hand`],
            start: 0,
            end: motion.end,
          },
    ),
    parts: [],
    family: handToFace.name,
    decisive: "atEar",
    interrupts: handToFace.interrupts,
    overlay: handToFace.overlay,
  });
}
