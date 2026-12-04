import {
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanWalkFacing,
  IAutoMovieMotionHumanWalkGait,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionHumanWalkSteps,
  IAutoMovieMotionManner,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareCarryHumanArmSwing,
} from "../../internal/arm-trajectory/swing/prepareCarryHumanArmSwing";
import { HumanSkill } from "../../skill/internal/HumanSkill";
import { motionManner } from "../internal/motionManner";
import { prepareMotionIntervalProgress } from "../../internal/phase-clock/prepareMotionIntervalProgress";
import type { IWalkFootEnd } from "../../internal/walk-foot-contacts/IWalkFootEnd";
import { type IWalkLocomoteGroundGround } from "../../internal/walking-terrain/IWalkLocomoteGroundGround";
import { type IWalkLocomoteSwingPlaces } from "../../internal/locomotion/IWalkLocomoteSwingPlaces";
import { type IWalkLocomoteSwingsSwing } from "../../internal/walking-terrain/IWalkLocomoteSwingsSwing";
import { type IWalkPoleCarriageHold } from "../../internal/locomotion/IWalkPoleCarriageHold";
import type { IWalkTempoPlan } from "../../internal/walk-tempo/IWalkTempoPlan";
import { WALK_ARM_SWING_RANGE } from "../../internal/locomotion/WALK_ARM_SWING_RANGE";
import { WALK_ELBOWS_RANGE } from "../../internal/locomotion/WALK_ELBOWS_RANGE";
import { WALK_POSTURE_PELVIS } from "../../internal/locomotion/WALK_POSTURE_PELVIS";
import { WALK_STRIDE_RANGE } from "../../internal/gait-admission/WALK_STRIDE_RANGE";
import { prepareWalkFacingShare } from "../../internal/locomotion/prepareWalkFacingShare";
import { prepareWalkHorizontalRoot } from "../../internal/locomotion/prepareWalkHorizontalRoot";
import { prepareWalkLocomoteGround } from "../../internal/walking-terrain/prepareWalkLocomoteGround";
import { prepareWalkLocomoteSolve } from "../../internal/walking-terrain/prepareWalkLocomoteSolve";
import { prepareWalkPoleCarriage } from "../../internal/locomotion/prepareWalkPoleCarriage";
import { prepareWalkPoleCarriageWrite } from "../../internal/locomotion/prepareWalkPoleCarriageWrite";
import { prepareWalkPosture } from "../../internal/locomotion/prepareWalkPosture";
import { prepareWalkReachShort } from "../../internal/locomotion/prepareWalkReachShort";
import { prepareWalkSupportHeight } from "../../internal/walking-terrain/prepareWalkSupportHeight";
import { walkCarriage } from "../../internal/locomotion/walkCarriage";
import { walkClear } from "../../internal/locomotion/walkClear";
import { walkClock } from "../../internal/walk-tempo/walkClock";
import { walkClockSteps } from "../../internal/walk-tempo/walkClockSteps";
import { walkClockWeary } from "../../internal/walk-tempo/walkClockWeary";
import { walkLocomoteGroundScheduled } from "../../internal/walking-terrain/walkLocomoteGroundScheduled";
import { walkLocomoteSwingPlaces } from "../../internal/locomotion/walkLocomoteSwingPlaces";
import { walkLocomoteSwings } from "../../internal/locomotion/walkLocomoteSwings";
import { walkPoleCarriageGrips } from "../../internal/locomotion/walkPoleCarriageGrips";
import { walkPoleCarriageKept } from "../../internal/locomotion/walkPoleCarriageKept";
import { walkStationCadenced } from "../../internal/locomotion/walkStationCadenced";
import { walkStationResolve } from "./walkStationResolve";
import { walkStepsTempo } from "../../internal/walk-tempo/walkStepsTempo";
import { walkSwing } from "../../internal/walk-foot-contacts/walkSwing";
import { walkWindows } from "../../internal/locomotion/walkWindows";

/*
 * Plan stepping locomotion in a gait: footprints, their timing, the pelvis and
 * the arms, shared by walking and running.
 * Parameter given: The action's context; `pace` is read by the caller only.
 * Parameter gait: The gait.
 * Parameter lead: The requested first swing foot at a standing entry.
 * Returns: The plan.
 */
export function walkLocomote(
  given: IAutoMovieMotionHumanActionContext<
    Omit<IAutoMovieMotionHumanWalkParams, "pace">
  >,
  gait: IAutoMovieMotionHumanWalkGait,
  lead?: AutoMovieHumanSide,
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
      : prepareWalkFacingShare(body)(context.entry, p, facing, forward);
  const longest: number = forward * share;
  // A tired member walks slower; a cadenced gait keeps its count (`walkClock.weary`).
  const weary: number = walkClockWeary(context, gait);
  const { plan: steps, clock }: ReturnType<typeof walkClockSteps> =
    walkClockSteps(
      context,
      {
        body,
        entry: context.entry,
        to: p.to,
        ...(p.via === undefined ? {} : { via: p.via }),
        ...(p.face === undefined ? {} : { face: p.face }),
        ...(facing === undefined ? {} : { facing }),
        speed: speed * share * weary,
        longest,
        period: preparePeriod(context, gait),
        swing: gait.swing,
        gait,
        ...walkStationCadenced(context, gait, speed * share * weary),
      },
      lead,
    );
  const duration: number = steps.end;
  const claim: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number =
    prepareWalkReachShort(body);

  const pelvis: ReturnType<typeof preparePelvis> = preparePelvis(steps);
  const { events, contacts }: ReturnType<typeof walkWindows> =
    walkWindows(steps);
  const tilt: ReturnType<typeof prepareEntryTilt> = prepareEntryTilt(
    context.entry.posture,
    steps,
  );
  // Every swing of the schedule, so each swing's constants are prepared as
  // the walk is planned rather than on the first second that reads them.
  const swings: IWalkLocomoteSwingsSwing[] = walkLocomoteSwings(steps);
  const places: IWalkLocomoteSwingPlaces = walkLocomoteSwingPlaces(swings);

  // The foot schedule and the swing both carry the original heel-strike time.
  const closing: NonNullable<Parameters<typeof walkSwing>[5]> = prepareClosing(
    steps.lastLanding,
  );
  // A flight gait's steps in place are a walk's (`walkStepsFootprints`).
  const stepped: NonNullable<Parameters<typeof walkSwing>[6]> = prepareStepped(
    steps.walked,
  );
  const scheduledAt: ReturnType<typeof walkSwing> = walkSwing(
    body,
    gait,
    (side: AutoMovieHumanSide, t: number): IWalkFootEnd =>
      walkLocomoteGroundScheduled(steps.foot(side, t)),
    swings,
    places,
    closing,
    stepped,
  );

  const walking: boolean =
    gait.swing < 1 && gait.bob === undefined && steps.inPlace !== true;
  const support: ReturnType<typeof prepareWalkSupportHeight> | undefined =
    walking
      ? prepareWalkSupportHeight(steps, body, gait.lift, pelvis, claim, swings)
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
    places,
  );
  // A swing joins the stance it left and the stance it lands in, each
  // settled at the swing's own two ends: constants of the step, settled once
  // for the plan, as its descent and its flight are.
  const unswung: ReturnType<typeof prepareWalkPosture> = prepareWalkPosture(
    body,
    gait,
    arms,
    elbows,
    steps,
    tilt,
    prepareWalkLocomoteSolve(
      {
        body,
        gait,
        steps,
        pelvis,
        ground,
        reached: walkSwing(
          body,
          gait,
          ground.end,
          swings,
          places,
          closing,
          stepped,
        ),
      },
      swings,
      places,
    ),
    swings,
    places,
  );

  // The swinging arms are carried clear of the body, the hands passing the
  // thighs no nearer than they hang beside them, by one abduction read
  // over one of its strides (`walkCarriage`), once for the plan.
  const full: ReturnType<typeof unswung> = unswung();
  const clearance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "clearance.armSwing" });
  const carried: Record<AutoMovieHumanSide, number> = walkCarriage(
    body,
    steps.events,
    duration,
    (t: number): IAutoMovieMotionHumanPosture => full(t, clock?.toFilm(t)),
    clearance,
  );

  // A hand carrying a long prop is driven by the walk, which takes the prop
  // over with a grip window, so the performance lets the walk's carriage
  // reach it (`walkPoleCarriage`).
  const poles: IWalkPoleCarriageHold[] = prepareWalkPoleCarriage(
    context,
    events,
    duration,
  );
  const planned: IWalkTempoPlan = {
    end: duration,
    events,
    contacts: [...contacts, ...walkPoleCarriageGrips(poles)],
    defaults: [clearance.use],
    ...(poles.length === 0
      ? {}
      : { holds: walkPoleCarriageKept(context, poles) }),
    horizontalRoot: prepareWalkHorizontalRoot(body, gait, steps, tilt),
    ...preparePosture(
      unswung,
      full,
      prepareCarryHumanArmSwing(carried),
      prepareWalkPoleCarriageWrite(body, poles),
    ),
  };

  // The steps' timing: uneven, entrained to a beat, or kept on a station (`walkClock`).
  return walkClock(context, planned, gait, clock);
}

/* Carry the entry's tilt about the hips until the first new footfall. */
function prepareEntryTilt(
  { pitch, roll }: IAutoMovieMotionHumanLean.IAngles,
  steps: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "events" | "end">,
): (t: number, forward: number) => IAutoMovieMotionHumanLean.IAngles {
  if (pitch === 0 && roll === 0)
    return (_t, forward) => ({ pitch: forward, roll: 0 });
  const landing: number = steps.events.find(
    ({ name, time }): boolean => time > 0 && /HeelStrike\d+$/.test(name),
  )?.time ?? steps.end;
  const through: (t: number) => number = prepareMotionIntervalProgress(
    0,
    landing,
  );
  return (t, forward) => {
    const rest: number = 1 - through(t);
    return { pitch: forward + pitch * rest, roll: roll * rest };
  };
}

/*
 * A step period drawn from the performer's own tempo; a called gait keeps it.
 */
function preparePeriod(
  context: IAutoMovieMotionHumanActionContext,
  gait: Pick<IAutoMovieMotionHumanWalkGait, "called">,
): (period: number) => number {
  if (gait.called === true) return (period: number): number => period;
  const jitter: ReturnType<typeof HumanSkill.prepareJitter> =
    HumanSkill.prepareJitter(context.skill);
  // The stream is stateless by index, so one stream serves every period.
  const tempo: ReturnType<typeof walkStepsTempo> = walkStepsTempo(context);
  return (period: number): number => jitter(tempo, period);
}

/*
 * The pelvis's joint angles at a second, its stride phase and amount, degrees.
 */
function preparePelvis(
  steps: Pick<IAutoMovieMotionHumanWalkSteps.IPlan, "phase" | "amount">,
): (
  t: number,
  phase?: number,
  amount?: number,
) => readonly [number, number, number] {
  return (
    t: number,
    phase: number = steps.phase(t),
    amount: number = steps.amount(t),
  ): readonly [number, number, number] => [
    0,
    WALK_POSTURE_PELVIS * Math.cos(2 * Math.PI * phase) * amount,
    WALK_POSTURE_PELVIS * Math.sin(2 * Math.PI * phase) * amount,
  ];
}

/*
 * Whether a foot's swing landing at a second lands in its closing stance.
 */
function prepareClosing({
  left,
  right,
}: IAutoMovieMotionHumanWalkSteps.IPlan["lastLanding"]): (
  side: AutoMovieHumanSide,
  on: number,
) => boolean {
  return (side: AutoMovieHumanSide, on: number): boolean =>
    on === (side === "left" ? left : right);
}

/*
 * Whether a swing landing at a second is a flight gait's step in place.
 */
function prepareStepped(
  walked: readonly number[],
): (side: AutoMovieHumanSide, on: number) => boolean {
  const from: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      walked.length,
      (index: number): number => walked[index]!,
    );
  return (_side: AutoMovieHumanSide, on: number): boolean =>
    walked[from(on)] === on;
}

/*
 * The take's posture at a second, its arms carried and its long props held. A
 * long held prop is carried tip raised ahead, lowered to a plant the walk is cut
 * into (`walkPoleCarriage`).
 */
function preparePosture(
  unswung: ReturnType<typeof prepareWalkPosture>,
  full: ReturnType<ReturnType<typeof prepareWalkPosture>>,
  carry: ReturnType<typeof prepareCarryHumanArmSwing>,
  hold: ReturnType<typeof prepareWalkPoleCarriageWrite>,
): Pick<IWalkTempoPlan, "posture" | "preparePosture"> {
  function held(
    read: ReturnType<ReturnType<typeof prepareWalkPosture>>,
  ): IWalkTempoPlan["posture"] {
    return (t, _projection, _evaluation, film): IAutoMovieMotionHumanPosture =>
      hold(carry(read(t, film)), t);
  }
  return {
    posture: held(full),
    preparePosture: (channels: readonly AutoMovieMotionHumanChannel[]) => {
      const legs: AutoMovieHumanSide[] = [];
      if (channels.includes("leftLeg")) legs.push("left");
      if (channels.includes("rightLeg")) legs.push("right");
      const read: ReturnType<typeof unswung> = unswung(legs, channels);
      return channels.includes("leftArm") || channels.includes("rightArm")
        ? held(read)
        : (t, _projection, _evaluation, film): IAutoMovieMotionHumanPosture =>
            read(t, film);
    },
  };
}
