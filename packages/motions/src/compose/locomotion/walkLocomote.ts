import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionManner,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { motionManner } from "../internal/motionManner";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { walkCarriage } from "./walkCarriage";
import { walkClear } from "./walkClear";
import { walkClock } from "./walkClock";
import { walkHorizontalRoot } from "./walkHorizontalRoot";
import { walkLocomoteSwings } from "./walkLocomoteSwings";
import { walkPosture } from "./walkPosture";
import { walkStepsTempo } from "./walkStepsTempo";
import { walkSupportHeight } from "./walkSupportHeight";
import { walkSwing } from "./walkSwing";
import { walkWindows } from "./walkWindows";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { walkStationResolve } from "./walkStation";
import { walkFacingShare } from "./walkFacing";
import { walkClockWeary } from "./walkClock";
import { walkClockSteps } from "./walkClock";
import { walkStationCadenced } from "./walkStation";
import { prepareWalkReachShort } from "./walkReachShort";
import { walkLocomoteGroundScheduled } from "./walkLocomoteGround";
import { prepareWalkLocomoteGround } from "./walkLocomoteGround";
import { prepareWalkLocomoteSolve } from "./walkLocomoteSolve";
import { prepareWalkPoleCarriage } from "./walkPoleCarriage";
import { walkPoleCarriageGrips } from "./walkPoleCarriage";
import { walkPoleCarriageKept } from "./walkPoleCarriage";
import { walkPoleCarriageWrite } from "./walkPoleCarriage";
import { carryHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { WALK_POSTURE_PELVIS } from "./walkPosture";
import type { IWalkLocomoteSwingsSwing } from "./walkLocomoteSwings";
import type { IWalkFootEnd } from "./walkFoot";
import type { IWalkLocomoteGroundGround } from "./walkLocomoteGround";
import type { IWalkPoleCarriageHold } from "./walkPoleCarriage";
import type { IWalkStationPlan } from "./walkStation";
import { WALK_REACH_SIDES } from "./walkReach";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { WALK_STRIDE_RANGE } from "./WALK_STRIDE_RANGE";
import { WALK_ARM_SWING_RANGE } from "./WALK_ARM_SWING_RANGE";
import { WALK_ELBOWS_RANGE } from "./WALK_ELBOWS_RANGE";
import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

/*
 * Plan stepping locomotion in a gait: footprints, their timing, the pelvis and
 * the arms, shared by walking and running.
 * Parameter given: The action's context; `pace` is read by the caller only.
 * Parameter gait: The gait.
 * Returns: The plan.
 */
export function walkLocomote(
  given: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  gait: IAutoMovieMotionHumanWalkGait,
): IAutoMovieMotionHumanActionPlan {
  // A station is a way read from its slot; without one the context is as given.
  const context: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  > = walkStationResolve(given);
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const l: number = m.hipHeight;
  const froude: number = gait.froude;
  const p: Omit<IAutoMovieMotionHumanWalkParams, "pace"> = context.params;
  const facing: IAutoMovieMotionHumanWalkFacing.IFacing | undefined = p.facing;
  // The manner's gait factors: its step and swing scale the authored step
  // and arm swing, and its tempo divides the speed at that step, so a weary
  // walk is slower in cadence as well as shorter in step.
  const manner: IAutoMovieMotionManner.IModifiers = motionManner(
    context,
    p.manner,
  );
  const speed: number =
    Math.sqrt(froude * AutoMovieEngineGravity.STANDARD * l) / manner.tempo;
  const authored: Record<"stride" | "arms", number> = {
    stride: p.stride ?? 1,
    arms: p.armSwing ?? 1,
  };
  const elbows: number = p.elbows ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within(
    "stride",
    authored.stride,
    WALK_STRIDE_RANGE.minimum,
    WALK_STRIDE_RANGE.maximum,
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "armSwing",
    authored.arms,
    WALK_ARM_SWING_RANGE.minimum,
    WALK_ARM_SWING_RANGE.maximum,
  );
  AutoMovieMotionHumanRefusal.Bound.within(
    "elbows",
    elbows,
    WALK_ELBOWS_RANGE.minimum,
    WALK_ELBOWS_RANGE.maximum,
    "degrees",
  );
  const stride: number = authored.stride * manner.step;
  const arms: number = authored.arms * manner.swing;
  walkClear(context);
  // Step length follows the speed actually requested by the manner.
  const effectiveFroude: number = froude / (manner.tempo * manner.tempo);
  const forward: number = stride * l * gait.step(effectiveFroude);
  // A walk that does not face its way keeps the share of its speed and
  // step its direction allows, at the same cadence.
  const share: number =
    facing === undefined
      ? 1
      : walkFacingShare(body, context.entry, p, facing, forward);
  const longest: number = forward * share;
  // A tired member walks slower; a cadenced gait keeps its count (`walkClock.weary`).
  const weary: number = walkClockWeary(context, gait);
  const { plan: steps, clock }: ReturnType<typeof walkClockSteps> =
    walkClockSteps(context, {
      body,
      entry: context.entry,
      to: p.to,
      ...(p.via === undefined ? {} : { via: p.via }),
      ...(p.face === undefined ? {} : { face: p.face }),
      ...(facing === undefined ? {} : { facing }),
      speed: speed * share * weary,
      longest,
      period: (seconds: number): number =>
        gait.called === true
          ? seconds
          : HumanSkill.jitter(context.skill, walkStepsTempo(context), seconds),
      swing: gait.swing,
      gait,
      ...walkStationCadenced(context, gait, speed * share * weary),
    });
  const duration: number = steps.duration;
  const claim: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
    prepareWalkReachShort(body);

  function pelvis(
    t: number,
    phase: number = steps.phase(t),
    amount: number = steps.amount(t),
  ): readonly [number, number, number] {
    return [
      0,
      WALK_POSTURE_PELVIS * Math.cos(2 * Math.PI * phase) * amount,
      WALK_POSTURE_PELVIS * Math.sin(2 * Math.PI * phase) * amount,
    ];
  }
  const { events, contacts }: ReturnType<typeof walkWindows> =
    walkWindows(steps);
  // Every swing of the schedule, so each swing's constants are prepared as
  // the walk is planned rather than on the first second that reads them.
  const swings: IWalkLocomoteSwingsSwing[] = walkLocomoteSwings(steps);

  // The foot schedule and the swing both carry the original heel-strike time.
  const closing: NonNullable<Parameters<typeof walkSwing>[4]> = (
    side: AutoMovieHumanSide,
    on: number,
  ): boolean => on === steps.lastLanding[side];
  // A flight gait's steps in place are a walk's (`walkStepsFootprints`).
  const stepped: NonNullable<Parameters<typeof walkSwing>[5]> = (
    _side: AutoMovieHumanSide,
    on: number,
  ): boolean => steps.walked.has(on);
  const scheduledAt: ReturnType<typeof walkSwing> = walkSwing(
    body,
    gait,
    (side: AutoMovieHumanSide, t: number): IWalkFootEnd =>
      walkLocomoteGroundScheduled(steps.foot(side, t)),
    swings,
    closing,
    stepped,
  );

  const walking: boolean =
    gait.swing < 1 && gait.bob === undefined && steps.inPlace !== true;
  const support: ReturnType<typeof walkSupportHeight> | undefined = walking
    ? walkSupportHeight(steps, body, gait.lift, pelvis, claim)
    : undefined;
  const ground: IWalkLocomoteGroundGround = prepareWalkLocomoteGround(
    {
      body,
      gait,
      steps,
      root: support?.root ?? steps.root,
      pelvis,
      claim,
      support,
      scheduled: scheduledAt,
      rockers: steps.rockers,
    },
    swings,
  );
  // A swing joins the stance it left and the stance it lands in, each
  // settled at the swing's own two ends: constants of the step, settled once
  // for the plan, as its descent and its flight are.
  const unswung: (
    seconds: number,
    legs?: readonly AutoMovieHumanSide[],
    channels?: readonly AutoMovieMotionHumanChannel[],
    resolution?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
  ) => IAutoMovieMotionHumanPosture = walkPosture(
    body,
    gait,
    arms,
    elbows,
    steps,
    prepareWalkLocomoteSolve(
      {
        body,
        gait,
        steps,
        pelvis,
        ground,
        reached: walkSwing(body, gait, ground.end, swings, closing, stepped),
      },
      swings,
    ),
    swings,
  );

  // The swinging arms are carried clear of the body, the hands passing the
  // thighs no nearer than they hang beside them, by one abduction read
  // over one of its strides (`walkCarriage`), once for the plan.
  const carried: Record<AutoMovieHumanSide, number> = walkCarriage(
    body,
    steps.events,
    duration,
    (
      at: number,
      _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      read?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    ): IAutoMovieMotionHumanPosture => unswung(at, undefined, undefined, read),
  );

  // A hand carrying a long prop is driven by the walk, which takes the prop
  // over with a grip window, so the performance lets the walk's carriage
  // reach it (`walkPoleCarriage`).
  const poles: IWalkPoleCarriageHold[] = prepareWalkPoleCarriage(
    context,
    events,
    duration,
  );
  const planned: IWalkStationPlan = {
    duration,
    events,
    contacts: [...contacts, ...walkPoleCarriageGrips(poles)],
    ...(poles.length === 0
      ? {}
      : { holds: walkPoleCarriageKept(context, poles) }),
    horizontalRoot: walkHorizontalRoot(body, gait, steps),
    posture: (
      seconds: number,
      channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      source?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[2],
    ): IAutoMovieMotionHumanPosture => {
      const resolution: IAutoMoviePoseResolution.Getter =
        prepareHumanPoseResolution(source);
      const legs: readonly AutoMovieHumanSide[] =
        channels === undefined
          ? WALK_REACH_SIDES
          : WALK_REACH_SIDES.filter((side: AutoMovieHumanSide): boolean =>
              channels.includes(`${side}Leg`),
            );
      const posture: IAutoMovieMotionHumanPosture = unswung(
        seconds,
        legs,
        channels,
        resolution,
      );
      if (
        channels !== undefined &&
        !channels.includes("leftArm") &&
        !channels.includes("rightArm")
      )
        return posture;
      // A long held prop is carried tip raised ahead, lowered to a plant
      // the walk is cut into (`walkPoleCarriage`).
      return walkPoleCarriageWrite(
        body,
        carryHumanArmSwing(posture, carried),
        poles,
        seconds,
      );
    },
  };

  // The steps' timing: uneven, entrained to a beat, or kept on a station (`walkClock`).
  return walkClock(context, planned, gait, clock);
}
