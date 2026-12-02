import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPresentHand,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Present a hand to a partner, as a hand is offered for a ring or a glove: the
 * palm goes, palm down and fingers forward, to where the arm reaches with the
 * upper arm hanging and the forearm level ahead, `INWARD` of the shoulder's
 * half width out from the midline, the upper arm's length below the shoulder,
 * the forearm and half the hand ahead, all from the body's own measure; it
 * stays the authored seconds and returns (`AutoMovieMotionHumanReach.arm`, the
 * elbow hanging). The approach and the return are free-space movements timed
 * over the hand's travel. Events: `ready` once presented, `relax` as it starts
 * back.
 */
export const presentHand: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPresentHand> =
  AutoMovieMotionHumanAuthoring.law({
    name: "presentHand",
    interrupts: {},
    plan: planPresentHand,
  });

/*
 * How far out from the midline the presented hand comes, as a share of the
 * shoulder's half width (provisional, missing: where a person offering a hand
 * for a ring holds it across the body; 0.3 brings the hand before the body's
 * middle, where either of a partner's hands takes it).
 */
const INWARD: number = 0.3;

/*
 * The presented palm's turn in the performer's floor frame: half a turn about
 * the forward axis, so the palm's outward normal points down and its fingers
 * stay forward.
 */
const PALM_DOWN: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: 1,
  w: 0,
};

/*
 * The hand's reach to the presented place, its hold and its return.
 */
function planPresentHand(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPresentHand>,
): IAutoMovieMotionHumanAuthoring.IAct {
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
  const reach: number = AutoMovieMotionHumanReach.measure(context, {
    limb: side === "left" ? "leftArm" : "rightArm",
    side,
    target: presented.target,
    seconds: 0,
    effector: presented.effector,
  }).travel;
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
  return {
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
  };
}
