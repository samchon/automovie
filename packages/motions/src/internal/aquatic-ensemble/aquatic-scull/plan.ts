import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanAquatic, IAutoMovieMotionHumanActionPlan, IAutoMovieMotionEvent, IAutoMoviePose, AutoMovieMotionHumanChannel, AutoMovieHumanoidBone, IAutoMovieMotionHumanPosture } from "@automovie/interface";
import { HUMAN_CHANNEL_ORDER } from "../../action-channels/HUMAN_CHANNEL_ORDER";
import { prepareHumanArmAnglesAngles } from "../../arm-placement/prepareHumanArmAnglesAngles";
import { trajectoryArmGoal } from "../../arm-placement/trajectoryArmGoal";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

import type { Context as AquaticPostureContext } from "../../aquatic-support/aquatic-posture/Context";
import type { IGoals as IAquaticScullGoals } from "./IGoals";
import { goals as aquaticScullGoals } from "./goals";
import { PERIOD } from "./PERIOD";
import { ARM_BONE } from "./ARM_BONE";

/**
 * Lay the stroke's arms on its goals (`goals`) as one admitted trajectory over
 * one stroke period, which every stroke replays at its phase.
 * Parameter context: The action's context.
 * Parameter station: The rower's station.
 * Returns: The traced plan.
 */
export function plan(
  context: AquaticPostureContext,
  station: IAutoMovieMotionHumanAquatic.Station,
): IAutoMovieMotionHumanActionPlan {
  // Both hands follow their handles from the first instant through the
  // period as one admitted trajectory of the two arms (trajectoryArmGoal), not a
  // fit of each arm afresh at every second, where the forearm went into the
  // trunk at the finish and the fit turned the forearm half a turn as the
  // handles swept: the hold fitted instant by instant on the branch and
  // swivel the instant before chose, clear of the body, at the strokes' own
  // pace.
  const { plan: laid, pace: fastest }: IAquaticScullGoals = aquaticScullGoals(context, station);
  // The strokes repeat. The stroke's phase wraps every `PERIOD` (`stroke`),
  // and the seat, handles and stretchers all ride the shell, so the arms'
  // joints repeat with it wherever the shell goes. One period is traced,
  // and every second plays it at the period's own phase, as a linearly
  // looped clip is prepared once and sampled at its wrapped time (Godot
  // 7c97c29, scene/animation/animation_blend_tree.cpp,
  // AnimationNodeAnimation::_process, LOOP_LINEAR: `Math::fposmod(time,
  // length)`).
  const once: IAutoMovieMotionHumanActionPlan = {
    ...laid,
    end: PERIOD,
    events: laid.events.filter(
      (event: IAutoMovieMotionEvent): boolean => event.time <= PERIOD,
    ),
  };
  function pace(): number {
    return fastest;
  }
  // The hands hold their handles from the first instant, so each arm's
  // trajectory starts on its own hold there, as the seated stroke shows it, not
  // on the entered arm: a standing entry's hanging arm swept to the handle
  // at that instant passes through the seated thighs.
  const first: IAutoMoviePose = prepareResolveHumanPosture(context.body)(
    once.posture(0),
  ).pose;
  const traced: IAutoMovieMotionHumanActionPlan = trajectoryArmGoal({
    context,
    plan: once,
    side: "left",
    rest: prepareHumanArmAnglesAngles("left")(first),
    span: { start: 0, ready: 0, relax: PERIOD, end: PERIOD },
    pace,
    with: [
      {
        side: "right",
        rest: prepareHumanArmAnglesAngles("right")(first),
      },
    ],
  });
  // The body is the law's own at the second; the arms, which the law then
  // leaves unread, are the traced period's at the wrapped second.
  const body: readonly AutoMovieMotionHumanChannel[] =
    HUMAN_CHANNEL_ORDER.filter(
      (channel: AutoMovieMotionHumanChannel): boolean =>
        channel !== "leftArm" && channel !== "rightArm",
    );
  // The joints a traced arm writes, by bone.
  const armBones: readonly AutoMovieHumanoidBone[] = (
    Object.keys(AutoMovieEngineBoneIndex) as AutoMovieHumanoidBone[]
  ).filter((bone: AutoMovieHumanoidBone): boolean => ARM_BONE.test(bone));
  function prepareStrokePlan(
    arms: IAutoMovieMotionHumanActionPlan,
  ): IAutoMovieMotionHumanActionPlan {
    function preparePosture(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      const demand: readonly AutoMovieMotionHumanChannel[] =
        channels === undefined
          ? body
          : channels.filter((channel) => body.includes(channel));
      const readBody: IAutoMovieMotionHumanActionPlan.Read =
        laid.preparePosture?.(demand) ?? laid.posture;
      const readArms: boolean =
        channels === undefined ||
        channels.includes("leftArm") ||
        channels.includes("rightArm");
      return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
        t = Math.max(0, Math.min(laid.end, t));
        const shown: IAutoMovieMotionHumanPosture = readBody(
          t,
          projection,
          evaluation,
        );
        if (!readArms) return shown;
        const played: IAutoMovieMotionHumanPosture = arms.posture(
          t - PERIOD * Math.floor(t / PERIOD),
          projection,
          evaluation,
        );
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...shown.joints,
        };
        for (const bone of armBones) {
          const angles: readonly [number, number, number] | undefined =
            played.joints[bone];
          if (angles !== undefined) joints[bone] = angles;
        }
        const {
          leftArm: _leftArm,
          rightArm: _rightArm,
          ...limbs
        }: IAutoMovieMotionHumanPosture["limbs"] = shown.limbs;
        return { ...shown, joints, limbs };
      };
    }
    return {
      ...laid,
      ...(arms.follows === undefined ? {} : { follows: arms.follows }),
      goals: laid,
      posture: preparePosture(),
      preparePosture,
    };
  }
  return {
    ...prepareStrokePlan(traced),
    prepare: (): IAutoMovieMotionHumanActionPlan =>
      prepareStrokePlan(traced.prepare?.() ?? traced),
  };
}
