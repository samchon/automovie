import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPresentHand,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { INWARD } from "./present-hand/INWARD";
import { PALM_DOWN } from "./present-hand/PALM_DOWN";

/**
 * The hand's reach to the presented place, its hold and its return.
 */
export function presentHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPresentHand>,
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanPresentHand = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("hold", params.hold, 0, "s");
  const side: AutoMovieHumanSide = params.side ?? "left";
  const measure: IAutoMovieMotionHumanBody["measure"] = context.body.measure;
  // In the entry's root frame: +X the performer's left, +Y up, +Z ahead; the
  // root stands at the pelvis, so the place's height is taken from it.
  const presented: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "offset",
      of: { type: "root" },
      transform: {
        position: {
          x: (side === "left" ? 1 : -1) * INWARD * measure.shoulderHalfWidth,
          y:
            measure.shoulderHeight -
            measure.upperArm -
            context.entry.posture.root.y,
          z: measure.forearm + measure.hand / 2,
        },
        rotation: PALM_DOWN,
      },
    },
    align: "frame",
    track: "frozen",
  };
  const reach: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: presented.target,
    effector: presented.effector,
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach },
          event: false,
        },
        { name: "ready", length: params.hold, fixed: true },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    family: "presentHand",
    interrupts: {},
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        stages: [
          { type: "goal", goal: presented, start: "ready", end: "relax" },
        ],
        back: "end",
        elbow: { type: "preset", preset: "hang" },
        recourse: [],
      }),
    ],
    decisive: "ready",
  });
}
