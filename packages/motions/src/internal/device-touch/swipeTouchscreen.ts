import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanSwipeTouchscreen,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { composeMotionHumanAction } from "../phase-clock/composeMotionHumanAction";
import { humanArmPhraseStroke } from "../arm-motion-phrases/humanArmPhraseStroke";
import { humanBaseUnder } from "../partner-contact/humanBaseUnder";
import { prepareHumanArmTargetOrigin } from "../arm-targeting/prepareHumanArmTargetOrigin";
import { prepareHumanArmTargetPoint } from "../arm-targeting/prepareHumanArmTargetPoint";
import { prepareHumanGripFingers } from "../partner-exchange/prepareHumanGripFingers";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import {
  prepareHumanHandPlacedTarget,
} from "../hand-kinematics/prepareHumanHandPlacedTarget";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { ISwipeTouchscreenScreen } from "./ISwipeTouchscreenScreen";
import type { ISwipeTouchscreenStroke } from "./ISwipeTouchscreenStroke";
import { prepareSwipeTouchscreenStroke } from "./prepareSwipeTouchscreenStroke";
import { readSwipeContactDuration } from "./readSwipeContactDuration";
import { swipeTouchscreenScreen } from "./swipeTouchscreenScreen";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { preparePlace as humanHandPreparePlace } from "../hand-placement/human-hand/preparePlace";

/**
 * One fingertip reaches a named touchscreen, swipes in its local X direction
 * and withdraws. `strokeStart` is touch-in, `strokeEnd` (also `relax`) is
 * touch-out. The hand returns to its entry pose at full duration. The stroke
 * takes 285.1 ms by default, the mean touch-in to touch-out duration from Jeong
 * and Liu (2017, doi:10.1080/00140139.2017.1313457). Jeong reports the measured
 * mean in Table 2.6 of his dissertation. The shared transport rule times the
 * reach and withdrawal. The contact carries no weight. The screen belongs to a
 * stationary fixture and the body keeps its entry stance. Stage a free hand in
 * front of the glass and within reach of the entire stroke. The next action can
 * cut in once the hand has withdrawn.
 */
export const swipeTouchscreen: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanSwipeTouchscreen> =
  {
    name: "swipeTouchscreen",
    interrupts: {
      any: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
    },
    plan: planSwipeTouchscreen,
  };

/**
 * Resolve the screen and compose an index fingertip stroke over the held entry
 * stance.
 * Parameter context: Entry posture, prop reader and normalized screen endpoints.
 * Returns: The composed stroke plan and its unloaded hand contact window.
 * On invalid hand, endpoints or duration, a screen
 * without a width, a movable or articulated screen, or a wrist path outside
 * geometric reach.
 */
function planSwipeTouchscreen(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwipeTouchscreen>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params, offset: start } = context;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const held: string | undefined = entry.holds[side];
  if (
    held !== undefined ||
    entry.supports.some((support): boolean => support.part === `${side}Hand`)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "hand",
      value: side,
      reason:
        held === undefined
          ? `The ${side} hand is supporting the entry stance`
          : `The ${side} hand already holds ${held}`,
      fix: "release the hand contact before the swipe or choose the other hand",
    });
  const duration: number = readSwipeContactDuration(params.duration);
  const {
    center,
    first,
    last,
    normal,
    forward,
  }: ISwipeTouchscreenScreen = swipeTouchscreenScreen(
    context.prop(params.prop),
    params,
    start,
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const tip: IAutoMovieVector3 = humanHandPrepareFrame(
    body,
    side,
    "indexTip",
  )(bones).point;
  const entryWrist: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!.worldPosition;
  if (
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(tip, center),
      normal,
    ) <= 0 ||
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(entryWrist, center),
      normal,
    ) <= 0
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "screen",
      value: `${params.prop}.${params.screen}`,
      reason: "the hand must start on the outward side of the screen",
      fix: "stage the performer in front of the display",
    });
  const handOrigin: IAutoMovieMotionHumanArmTarget.IOrigin =
    prepareHumanArmTargetOrigin(
      body,
      side,
      "wrist",
    )(bones, { origin: entry.posture.root, yaw: entry.posture.yaw });

  // The stroke's goal is evaluated with the point shape. Its zero-weight
  // origin therefore needs that shape's tip offset from the entry wrist.
  const origin: IAutoMovieMotionHumanArmTarget.IOrigin = {
    ...handOrigin,
    point: AutoMovieEngineVector3.add(
      handOrigin.point,
      AutoMovieEngineQuaternion.rotateVector(
        handOrigin.rotation,
        humanHandPrepareOffset(body, side, "indexTip", "point")().point,
      ),
    ),
  };
  const rest: IAutoMovieVector3 = prepareHumanArmTargetPoint(origin)(
    entry.posture,
  );
  const { clock, touchIn, touchOut, point }: ISwipeTouchscreenStroke =
    prepareSwipeTouchscreenStroke({
      first,
      last,
      rest,
      duration,
      start,
      tempo: context.tempo ?? 1,
    });
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    clock.end,
  );
  const target: IAutoMovieMotionHumanArmTarget.ITarget =
    prepareHumanHandPlacedTarget(body, side, {
      surface: "indexTip",
      shape: "point",
      forward,
    })(entry.posture, {
      point: AutoMovieEngineVector3.prepareLerp(first, last)(0.5),
      normal,
    });

  // With a fixed hand rotation, the wrist runs the same line as the tip.
  const wrist: IAutoMovieVector3 = humanHandPreparePlace(
    body,
    side,
    target.surface,
    target.shape,
  )(first, target.rotation).point;
  const shoulder: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  const nearStart: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist,
    shoulder,
  );
  const run: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(last, first);
  const length: number = AutoMovieEngineVector3.length(run);
  AutoMovieMotionHumanRefusal.Bound.above("swipe distance", length, 0, "m");
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(run);
  const nearest: number = Math.max(
    0,
    Math.min(length, -AutoMovieEngineVector3.dot(nearStart, axis)),
  );
  const closest: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.add(
      nearStart,
      AutoMovieEngineVector3.scale(axis, nearest),
    ),
  );
  const farthest: number = Math.max(
    AutoMovieEngineVector3.length(nearStart),
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.add(nearStart, run)),
  );
  const { upperArm, forearm } = body.measure;
  if (farthest > upperArm + forearm || closest < Math.abs(upperArm - forearm))
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "screen",
      value: `${params.prop}.${params.screen}`,
      reason: `The ${side} wrist needs ${Math.round(closest * 1000)} to ${Math.round(farthest * 1000)} mm of reach from its shoulder for this swipe`,
      fix: "place the screen and stance so the acting hand can reach the full swipe",
    });

  const elbow: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex[`${side}LowerArm`]]!.worldPosition;
  const bend: (ratio: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(elbow, target.bend);
  const weight: (t: number) => number = clock.envelope(
    ["start", "ready"],
    ["relax", "end"],
  );
  const arm: IAutoMovieMotionHumanPrimitive = humanArmPhraseStroke({
    body,
    clock,
    side,
    origin,
    path: (
      _: IAutoMovieMotionHumanPosture,
      t: number,
      ratio: number,
    ): IAutoMovieMotionHumanArmTarget.ITarget => ({
      ...target,
      point: point(ratio),
      bend: bend(weight(t)),
    }),
  });
  const entryFingers: IAutoMovieMotionHumanPosture["joints"] =
    prepareHumanGripFingers(side)(entry.pose);
  const pointing: IAutoMovieMotionHumanPosture["joints"] = HumanHandShape(
    side,
    "point",
  );
  // Each pointing digit with the flexion it enters with, in the shape's order.
  const digits: {
    digit: AutoMovieHumanoidBone;
    entered: readonly [number, number, number];
    pointed: readonly [number, number, number];
  }[] = (Object.keys(pointing) as AutoMovieHumanoidBone[]).map(
    (digit: AutoMovieHumanoidBone) => ({
      digit,
      entered: entryFingers[digit] ?? [0, 0, 0],
      pointed: pointing[digit]!,
    }),
  );
  const swipe: IAutoMovieMotionHumanPrimitive = {
    ...arm,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      before?: (t: number) => IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const blend: number = weight(t);
      if (blend === 0) return posture;
      const moved: IAutoMovieMotionHumanPosture = arm.write(posture, t, before);
      if (blend === 1) return moved;
      for (const { digit, entered, pointed } of digits)
        moved.joints[digit] = [
          entered[0] + (pointed[0] - entered[0]) * blend,
          entered[1] + (pointed[1] - entered[1]) * blend,
          entered[2] + (pointed[2] - entered[2]) * blend,
        ];
      return moved;
    },
  };
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base,
    clock,
    contact: "stroke",
    primitives: [swipe],
  });
  return {
    ...plan,
    contacts: [
      ...plan.contacts,
      {
        kind: "bear",
        part: `${side}Hand`,
        region: side === "left" ? "indexTipLeft" : "indexTipRight",
        load: 0,
        support: { kind: "prop", subject: params.prop },
        start: touchIn / clock.end,
        end: touchOut / clock.end,
      },
    ],
  };
}
