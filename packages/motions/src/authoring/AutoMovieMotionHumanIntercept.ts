import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionOscillator,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionOscillator,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanLimbKey } from "../internal/prepared-tracks/IHumanLimbKey";
import { placeHumanKeys } from "../internal/prepared-tracks/placeHumanKeys";
import { prepareHumanCurve } from "../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrack } from "../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../internal/action-preparation/prepareHumanPart";
import { joinHumanParts } from "../internal/part-composition/joinHumanParts";
import {
  HUMAN_INTERCEPT_ZERO as ZERO,
} from "../internal/reach-placement/HUMAN_INTERCEPT_ZERO";
import {
  prepareHumanReachIntercept,
} from "../internal/reach-placement/prepareHumanReachIntercept";
import {
  readHumanNumericDefault as defaulted,
} from "../internal/reach-placement/readHumanNumericDefault";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedVector } from "../internal/prepared-track-sampling/prepareReadPreparedVector";
import { AutoMovieMotionHumanAuthoring } from "./AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "./AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBend } from "./AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanEntry } from "./AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import type { IHumanLimbBeneath } from "../internal/reach-placement/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "../internal/reach-placement/IHumanLimbBeneathGoal";
import { prepareHumanInterceptCapture } from "../internal/capture/prepareHumanInterceptCapture";
import { prepareHumanLimbBeneath } from "../internal/reach-placement/prepareHumanLimbBeneath";
import { prepareHumanNaturalBend } from "../internal/body-kinematics/prepareHumanNaturalBend";
import { prepareHumanPairedIntercept } from "../internal/action-preparation/prepareHumanPairedIntercept";

/**
 * Meets a moving object with a hand, and absorbs its momentum after the
 * contact: a catch, a trap, a receive.
 *
 * Use `solve` to find where and when a hand can meet a thrown, kicked or struck
 * prop, then lay the act's phases so the contact falls on that second, close
 * the hand on the prop with `AutoMovieMotionHumanGrip.on` (`take`), and add
 * `give` after the contact. For a prop at rest, grip it directly; for a prop
 * handed over by another performer, use `AutoMovieMotionHumanCustody`.
 *
 * Invariants a change must keep: the flight is read once per solve, from the
 * prop reader's flight search (`flightApproach`), which leaves this action's
 * catching hands out of what the prop meets, since the plain `frame` would
 * show the ball deflected by the carrier's own hand; nothing is clamped, so a
 * meeting outside the reach or the aimed time is refused; and the earliest
 * meeting is bracketed on a fixed grid and closed by bisection on the
 * yes-or-no condition, so it never depends on a seed.
 */
export namespace AutoMovieMotionHumanIntercept {
  /**
   * Where and when a hand meets a moving prop: the earliest second in the
   * window at which the prop's flight comes within the hand's reach in time, or
   * a second the law pins.
   *
   * A hand can meet the prop at a second when two things hold. First, the palm
   * reaches the prop's near surface with the elbow still bent at least the
   * defaults' `reach.margin` (30 degrees, Morrey et al. 1981), measured by
   * `AutoMovieMotionHumanReach.measure`, so the arm has room left to give.
   * Second, the aimed movement over the palm's travel from where it is at the
   * action's start fits in the seconds since the start, timed by Fitts's law
   * (Fitts 1954, in MacKenzie's Shannon form) at the performer's skill
   * (`AutoMovieMotionHumanVariation.accuracy`).
   *
   * The flight is the launch record of the prop that the throwing action named
   * by `anchor` publishes. It is read with this action's catching hands left
   * out of what the prop meets (the law's `catches`). The earliest meeting is
   * bracketed on a 1/240 s grid and closed by bisection to a microsecond. With
   * `at`, the meeting is that second or a refusal, never a nearby one. Of
   * several hands, the earliest wins, then the one with the most room to
   * spare. A prepared base supplies the shoulder at each candidate second.
   * Approach travel is relative to the receiver's carried root frame.
   *
   * The result's `reach` and `width` are an aimed approach's distance and
   * target width (`IAutoMovieMotionHumanPhasesAimed`), and its `velocity` the
   * prop's at the meeting, which `give` absorbs. Its `defaults` and
   * `variations` are the values the solve read; `give` reports them.
   *
   * Variation: skill changes the aimed time, so a novice meets a fast ball
   * later along its path, or misses a meeting an expert makes. The seed changes
   * nothing, and a refusal never depends on it.
   *
   * Use it for a thrown, kicked or struck prop: it finds the meeting and
   * nothing else. The closure on the prop is `AutoMovieMotionHumanGrip.on` with
   * `take`, its `at` on this meeting's second. For a prop at rest, grip it
   * directly; for a prop handed over, use
   * `AutoMovieMotionHumanCustody.receive`.
   *
   * @param context The occurrence's context.
   * @param props The prop, the throwing action's anchor, the hands allowed
   *   (both when absent), the window in seconds since the action's start and
   *   the pinned second.
   * @returns The meeting.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` (axis `prop`) for a
   *   fixed, worn or self-moving prop, or one whose reader tracks no flights:
   *   intercept a thrown, kicked or struck prop in a performance that places
   *   its launches. `participant` (axis `anchor`) when the anchored action
   *   publishes no single launch of the prop: name the action that releases it.
   *   `reach` (axis `from`) when the launch carries the prop at no second of
   *   the window, or its path never comes within reach in time, with `feasible`
   *   the seconds at which a hand could meet it: widen the window to those
   *   seconds or stand on the prop's path. `reach` (axis `at`) when the pinned
   *   second is off the flight, or the prop then lies beyond every allowed
   *   hand's reach or too far to reach by then, with `feasible` as before: pin
   *   a second the reach can make, or stand closer. When `reachAxis` is
   *   `partner`, a pinned geometric miss names that axis and the launch anchor.
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISolve,
  ): IAutoMovieMotionHumanIntercept.IIntercept {
    return prepareHumanReachIntercept(context, props);
  }

  /**
   * The hands carried along the incoming velocity after the contact and back,
   * absorbing the prop's momentum: the "give" of a catch.
   *
   * From the meeting second each named hand's goal moves by the exact response
   * of a damped harmonic oscillator released from rest with the prop's velocity
   * (`AutoMovieEngineMotionOscillator`; Franklin, Powell and Workman 1998, ch.
   * 6), at the defaults `give.frequency` and `give.damping`. The starting rate
   * is the prop's speed, lowered so the farthest excursion stays within
   * `give.depth`, so a slow ball gives less. The arm is fitted at the meeting,
   * at its turn and where it has settled to 2 % (Ogata 2010, §5-3), those within
   * the window, with its elbow on the natural pole (Kim, Li, Milutinović and
   * Rosen 2012). The position curve adds keys only where needed to follow the
   * displaced goal in its holding frame within film refinement. The held prop
   * travels with the hand through its custody. The weight falls to zero by
   * `until`, over the response's 2 % settling time or over the whole window
   * when that is shorter.
   *
   * The part is one limb track on each named hand's arm over the goal a grip
   * or a reach beneath holds for it at the meeting (`context.beneath`, bound by
   * `AutoMovieMotionHumanAuthoring.over`), reading the same live input that
   * goal is held in. It emits `secured` where the excursion turns back, the
   * moment the prop's momentum is spent. It reports the three give defaults it
   * read, and the meeting's own defaults and skill ranges. Skill and seed
   * change nothing in the give itself.
   *
   * Use it after a catch or trap closed by `AutoMovieMotionHumanGrip.on`
   * (`take`) or a reach that placed the hand at the meeting, bound beneath it
   * with `AutoMovieMotionHumanAuthoring.over`. A bat or racket that strikes the
   * ball away gives nothing: use `AutoMovieMotionHumanReach.strike`.
   *
   * @param context The occurrence's context, over the parts that place the
   *   hands at the meeting.
   * @param props The phases, the hands, the meeting `solve` returned and the
   *   instant the give ends (the action's end when absent).
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `until`) when the
   *   give would end at or before the meeting: end it at an instant after the
   *   contact. `parameter` (axis `sides[i]`) when no part beneath holds that
   *   hand's goal at the meeting: give only with the hands a grip or a reach
   *   beneath places at the contact. Both refusals depend on the act's
   *   instants and goals alone, never on the seed. A key the arm cannot take
   *   refuses with the limb fit's kind, its axis under `keys[i]`.
   */
  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.IGive<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const frequency: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "give.frequency",
    );
    const damping: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "give.damping",
    );
    const spring: IAutoMovieMotionOscillator.ISpring = {
      frequency: frequency.value,
      damping: damping.value,
    };
    const depth: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "give.depth",
    );
    const turn: IAutoMovieMotionOscillator.IPeak =
      AutoMovieEngineMotionOscillator.peak(spring);
    const start: number = props.intercept.time;
    const end: number =
      props.end === undefined ? props.phases.end : props.phases.time(props.end);
    if (!(end > start))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "until",
        value: props.end,
        feasible: {
          kind: "range",
          minimum: start,
          maximum: props.phases.end,
          unit: "s",
          open: "minimum",
        },
        reason: `the give ends at ${end.toFixed(3)} s, not after the meeting at ${start.toFixed(3)} s`,
        fix: "end the give at an instant after the contact",
      });
    // The hands start along the object's incoming velocity at its speed, or
    // slower where that speed would carry them past the give's depth: the
    // excursion is linear in the initial rate (`peak`).
    const speed: number = AutoMovieEngineVector3.length(
      props.intercept.velocity,
    );
    const rate: IAutoMovieVector3 =
      speed === 0
        ? ZERO
        : AutoMovieEngineVector3.scale(
            props.intercept.velocity,
            Math.min(speed, depth.value / turn.reach) / speed,
          );
    const settled: number = AutoMovieEngineMotionOscillator.settling({
      ...spring,
      share: SETTLED,
    });
    // The response keyed at the meeting, at its turn (a stop: its rate is
    // zero there) and where it has settled, those inside the window.
    const times: number[] = [
      start,
      start + turn.time,
      start + settled,
    ].filter(
      (time: number, i: number, all: number[]): boolean =>
        time <= end && (i === 0 || time > all[i - 1]!),
    );
    // The give holds its full weight and lets go over the response's settling
    // time, or over the whole window when that is shorter, so the weight's
    // fall meets a hand already back at rest within `SETTLED` of its peak.
    const release: number = end - Math.min(end - start, settled);
    const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
      { time: start, value: 1 },
      ...(release > start ? [{ time: release, value: 1 }] : []),
      { time: end, value: 0 },
    ].map(
      (key: { time: number; value: number }): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "stop",
        ...key,
      }),
    );
    const advance: ReturnType<
      typeof AutoMovieEngineMotionOscillator.prepareAdvance
    > = AutoMovieEngineMotionOscillator.prepareAdvance({
      ...spring,
      state: { value: ZERO, rate },
    });
    const shifts: Map<number, IAutoMovieVector3> = new Map();
    function shiftAt(time: number): IAutoMovieVector3 {
      const prepared: IAutoMovieVector3 | undefined = shifts.get(time);
      if (prepared !== undefined) return prepared;
      const shift: IAutoMovieVector3 = advance(time - start).value;
      shifts.set(time, shift);
      return shift;
    }
    const held: IHeld[] = props.sides.map(
      (side: AutoMovieHumanSide, i: number): IHeld =>
        prepareHeldAt(context, side, i)(start),
    );
    return prepareHumanPart({
      tracks: held.map(
        (hand: IHeld): IAutoMovieMotionHumanPreparedLimb => {
          const given: IGiven = prepareGiven(context, hand, shiftAt);
          return prepareHumanLimbTrack({
            start,
            end,
            weight,
            body: context.body,
            limb: hand.beneath.limb,
            ...(hand.beneath.input === undefined
              ? {}
              : { input: hand.beneath.input.name }),
            keys: times.map(
              (t: number): IHumanLimbKey => given.key(t, t === start),
            ),
            position: (): IAutoMovieMotionHumanPreparedCurve =>
              given.position(times, end),
            command: "AutoMovieMotionHumanIntercept.give",
            ...(context.work === undefined ? {} : { work: context.work }),
          });
        },
      ),
      inputs: held.flatMap(
        (hand: IHeld): IAutoMovieMotionHumanPreparedInput[] =>
          hand.beneath.input === undefined ? [] : [hand.beneath.input],
      ),
      events: [
        {
          name: "secured",
          time: Math.min(props.phases.end, start + turn.time),
        },
      ],
      // The meeting's own reads travel with the give that follows it.
      defaults: [
        ...props.intercept.defaults,
        frequency.use,
        damping.use,
        depth.use,
      ],
      variations: props.intercept.variations,
    });
  }

  /**
   * Take a spherical sporting ball out of flight with one hand.
   *
   * Use it after `solve`, with `time` on its second. On a playing, declare
   * the ball and the receiving hand in `catching` to reserve them in flight.
   *
   * The hand opens on the way to the ball's authored `grip`, closes at
   * `time`, then gives along the incoming velocity as `give` does. Later
   * stages move the ball in the same grip. Use `AutoMovieMotionHumanGrip.on`
   * for a ball at rest and `AutoMovieMotionHumanCustody.receive` for a handover.
   *
   * The hold starts at `caught`, carries the fitted fingers, and names the
   * original launch read at closure. Performance checks its final displayed
   * world frame and the receiving hand. `secured` marks the turn of the give.
   * The grip, meeting and give report their defaults and variation reads.
   *
   * Skill sets the aimed approach in `solve` and the aperture margin in
   * `Grip.on`. The fitted closure stays on the meeting.
   *
   * Modeled on MoveIt `AttachedBody`
   * (`moveit_core/robot_state/src/attached_body.cpp` at
   * 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b).
   *
   * @param context The occurrence's context.
   * @param props The prop, the hand, the meeting and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `at` for a second
   *   different from the meeting, on `start` or `until` for an empty approach
   *   or give, on `sides` for a missing or repeated hand, and on
   *   `stages[i].start` for a held stage at or before closure. `channel` on
   *   `sides[i]` for a hand already holding a prop. `affordance` on `prop` for
   *   a ball without a single-hand spherical grip or a requested two-hand
   *   reception. `reach` on `prop` if the flight, meeting and grip frame
   *   disagree at closure. Includes the refusals of `Grip.on` and `give`.
   */
  export function take<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ITake<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    const {
      phases,
      meeting,
      prop,
    }: IAutoMovieMotionHumanIntercept.ITake<Instant> = props;
    const time: number = phases.time(props.time);
    if (time !== meeting.time)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "at",
        value: time,
        feasible: {
          kind: "range",
          minimum: meeting.time,
          maximum: meeting.time,
          unit: "s",
        },
        reason: `the closure at ${time} s must coincide with the meeting at ${meeting.time} s`,
        fix: "lay the closure phase on the solved meeting second",
      });
    const start: number = phases.time(props.start);
    if (!(start < time))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "start",
        value: start,
        reason: "the hand needs an approach before closure",
        fix: "start approaching the ball before the meeting",
      });
    const end: number =
      props.end === undefined ? phases.end : phases.time(props.end);
    if (!(end > time))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "until",
        value: end,
        reason: "the give needs time after closure",
        fix: "end the give after the meeting",
      });
    const sides: readonly AutoMovieHumanSide[] = props.sides ?? [meeting.side];
    if (
      sides.length === 0 ||
      sides.some(
        (side: AutoMovieHumanSide, i: number): boolean => sides.indexOf(side) !== i,
      )
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "sides",
        value: sides,
        reason: "the catch needs at least one hand and each hand occurs once",
        fix: "name the receiving hand once, or omit sides to use the meeting's hand",
      });
    for (const [i, side] of sides.entries()) {
      const held: string | undefined = context.entry.holds[side];
      if (held !== undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "channel",
          axis: `sides[${i}]`,
          value: side,
          reason: `the ${side} hand enters holding ${held}`,
          fix: "free the receiving hand before the catch",
        });
    }
    const stages: readonly IAutoMovieMotionHumanReach.IStage<Instant>[] =
      props.stages ?? [];
    for (const [i, stage] of stages.entries())
      if (!(phases.time(stage.start) > time))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `stages[${i}].start`,
          value: stage.start,
          reason: "a stage of the held ball starts after the closure",
          fix: "place the stage after the meeting",
        });
    const caught: IAutoMovieMotionPropHold.ICapture =
      prepareHumanInterceptCapture(
        context.prop(prop),
        prop,
        meeting,
        context.offset + time,
        context.offset + start,
        sides.length,
      );
    const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
      context,
      {
        phases,
        target: { type: "site", entity: prop, site: "grip" },
        side: sides[0]!,
        start: props.start,
        time: props.time,
        take: true,
        stages,
      },
    );
    const response: IAutoMovieMotionHumanPreparedPart = give(
      AutoMovieMotionHumanAuthoring.over(context, [grip]),
      {
        phases,
        sides,
        intercept: meeting,
        ...(props.end === undefined ? {} : { end: props.end }),
      },
    );
    const part: IAutoMovieMotionHumanPreparedPart =
      joinHumanParts([grip, response]);
    return {
      ...part,
      events: [...grip.events, { name: "caught", time }, ...response.events],
      holds: grip.holds.map(
        (hold: IAutoMovieMotionHumanPreparedHold): IAutoMovieMotionHumanPreparedHold =>
          ({ ...hold, caught }),
      ),
    };
  }

  /**
   * Receive an anchored launch with one hand at an authored flight second.
   *
   * Place the approach and catch relative to the original release and keep
   * the entered or carried base. Refuse a release removed by a cut, a catch
   * before the anticipation can begin, and a flight the hand cannot take.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The anchor identifies the one launch carrying the ball.
   * @evidence contracts/development/implementation.md#principled-implementation The clock places the anticipated contact relative to the original film release.
   * @evidence contracts/development/implementation.md#efficient-algorithms One prepared interception and take part supplies the resulting tracks.
   */
  export function prepareSingle(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISingle,
  ): IAutoMovieMotionHumanIntercept.IPreparedSingle {
    const { partner, ball, hand, intercept, anticipation, recovery }: IAutoMovieMotionHumanIntercept.ISingle = props;
    const carried: boolean = context.carrier !== undefined;
    if (!carried) {
      AutoMovieMotionHumanEntry.base(context, ["standing"]);
      AutoMovieMotionHumanEntry.planted(context);
    }
    AutoMovieMotionHumanEntry.free(context, { side: hand, axis: "hand" });
    AutoMovieMotionHumanRefusal.Bound.above("intercept", intercept, 0, "s");
    const source: IAutoMovieMotionHumanPlacedAction = context.action(partner);
    const launches: readonly IAutoMovieMotionPropLaunch[] =
      source.motion.launches.filter(({ prop }) => prop === ball);
    const [launch] = launches;
    if (launches.length !== 1 || launch === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "partner",
        value: partner,
        reason: `the anchored action must publish one launch of ${ball}`,
        fix: "name the action that releases the ball",
      });
    const released: number = source.offset + launch.time;
    if (released < source.entryTime || released > source.end)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "partner",
        value: partner,
        reason: "the source playing's release lies outside its placed span",
        fix: "keep the release within the source playing's cut",
      });
    const minimum: number = context.offset - released + anticipation;
    AutoMovieMotionHumanRefusal.Bound.least(
      "intercept",
      intercept,
      minimum,
      "s",
    );
    const prepare: number = intercept - minimum;
    const contact: number = prepare + anticipation;
    const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "prepare" | "contact" | "end"> = AutoMovieMotionHumanPhases.sequence(
      context,
      {
        phases: [
          {
            name: "approach",
            length: { type: "at", time: prepare },
            event: false,
          },
          { name: "prepare", length: { type: "at", time: contact } },
          { name: "contact", length: recovery, fixed: true },
        ],
      },
    );
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.entered(context, { phases });
    const supported: IAutoMovieMotionHumanActionContext = carried
      ? context
      : AutoMovieMotionHumanAuthoring.over(context, [base]);
    const closure: number = phases.time("contact");
    const meeting: IAutoMovieMotionHumanIntercept.IIntercept =
      solve(supported, {
        prop: ball,
        sides: [hand],
        anchor: partner,
        reachAxis: "partner",
        start: Math.max(0, released - context.offset),
        end: closure,
        time: closure,
      });
    const part: IAutoMovieMotionHumanPreparedPart =
      take(supported, {
        phases,
        prop: ball,
        sides: [hand],
        meeting,
        start: "approach",
        time: "contact",
      });
    return { phases, base, part };
  }

  /**
   * Prepare a two-palm reception at an exact second on a launched sphere's flight.
   *
   * The original launch must still own the ball when the palms meet it. The
   * palms face the incoming path, give with the ball for 0.15 s at neutral
   * tempo and carry it to the chest. Both holds carry the same launch receipt.
   * When a carrier is present its base continues beneath the receiving arms.
   * Otherwise the receiver enters standing with both feet planted.
   *
   * Compose the returned `phases`, `base` and `part` with
   * `AutoMovieMotionHumanAuthoring.prepare`. On a playing, reserve both hands
   * for the ball in `catching` so they do not deflect its incoming flight.
   *
   * @param context The receiver's entry, placement and flight readers.
   * @param props The launch's action anchor and ball, and seconds after release.
   * @returns The fitted receiving part, its clock and the base beneath it.
   * @throws {AutoMovieMotionHumanRefusal} For a base or hand that cannot receive,
   *   an absent or ambiguous launch, a ball without spherical flight, or a
   *   meeting that exceeds reach or falls too early to prepare.
   * @see https://github.com/samchon/automovie/issues/4464
   */
  export function preparePaired(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.IPaired,
  ): IAutoMovieMotionHumanIntercept.IPreparedPaired {
    return prepareHumanPairedIntercept(context, props);
  }
}

/*
 * A hand giving: its side and the goal a part beneath holds for it.
 */
interface IHeld {
  side: AutoMovieHumanSide;
  beneath: IHumanLimbBeneath;
}

/*
 * The goal the parts beneath hold for a hand at the meeting, or the refusal
 * of a hand none places there.
 */
function prepareHeldAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  index: number,
): (t: number) => IHeld {
  const held: (t: number) => IHumanLimbBeneath | undefined =
    prepareHumanLimbBeneath(context, side === "left" ? "leftArm" : "rightArm");
  return (t: number): IHeld => {
    const beneath: IHumanLimbBeneath | undefined = held(t);
    if (beneath === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `sides[${index}]`,
        value: side,
        reason: `no part beneath holds the ${side} hand's goal at the meeting, so it has nothing to give with`,
        fix: "give only with the hands a grip or a reach beneath places at the contact",
      });
    return { side, beneath };
  };
}

/*
 * Prepare the displaced goal in its holding frame. Its position curve can
 * refine the response without fitting the arm again between its landmarks.
 */
function prepareGiven(
  context: IAutoMovieMotionHumanActionContext,
  hand: IHeld,
  shiftAt: (t: number) => IAutoMovieVector3,
): IGiven {
  const hanging: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    hand.side,
  )(context.entry.posture);
  const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
    prepareHumanNaturalBend(context, hand.side);
  const samples: Map<number, IGiveSample> = new Map();
  function at(t: number): IGiveSample {
    const prepared: IGiveSample | undefined = samples.get(t);
    if (prepared !== undefined) return prepared;
    const held: IHumanLimbBeneathGoal = hand.beneath.goal(t);
    const shift: IAutoMovieVector3 = shiftAt(t);
    const sample: IGiveSample = {
      held,
      shift,
      point: AutoMovieEngineVector3.add(
        held.point,
        held.frame === undefined
          ? shift
          : AutoMovieEngineRigidTransform.prepareLocalDirection(held.frame)(
              shift,
            ),
      ),
    };
    samples.set(t, sample);
    return sample;
  }
  return {
    key(t: number, first: boolean): IHumanLimbKey {
      const { held, point, shift }: IGiveSample = at(t);
      const frame: IAutoMovieRigidTransform | undefined = held.frame;
      // A catch declares no pole of its own at a singular natural bend.
      const bend: IAutoMovieVector3 =
        natural(AutoMovieEngineVector3.add(held.world, shift)) ?? hanging;
      return {
        type: first ? "pass" : "stop",
        time: t,
        goal: {
          point,
          rotation: held.rotation,
          bend:
            frame === undefined
              ? bend
              : AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(bend),
        },
        pose: context.entry.pose,
        ...(frame === undefined ? {} : { frame }),
      };
    },
    position(
      times: readonly number[],
      end: number,
    ): IAutoMovieMotionHumanPreparedCurve {
      const stops: ReadonlySet<number> = new Set([...times.slice(1), end]);
      let curve!: IAutoMovieMotionHumanPreparedCurve;
      placeHumanKeys({
        times: times.at(-1) === end ? times : [...times, end],
        error: (keys: readonly number[]): ((t: number) => number) => {
          curve = prepareHumanCurve({
            type: "vector",
            keys: keys.map(
              (time: number): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                type: stops.has(time) ? "stop" : "pass",
                time,
                value: at(time).point,
              }),
            ),
          });
          const read: (t: number) => IAutoMovieVector3 =
            prepareReadPreparedVector(curve);
          return (t: number): number =>
            AutoMovieEngineVector3.distance(read(t), at(t).point) /
            AutoMovieEngineFilmTolerance.REFINEMENT;
        },
      });
      return curve;
    },
  };
}

/* The given wrist's discrete fits and its refined position. */
interface IGiven {
  key(t: number, first: boolean): IHumanLimbKey;
  position(times: readonly number[], end: number): IAutoMovieMotionHumanPreparedCurve;
}

/* One wrist goal and its displacement, reused across its preparation steps. */
interface IGiveSample {
  held: IHumanLimbBeneathGoal;
  point: IAutoMovieVector3;
  shift: IAutoMovieVector3;
}

/*
 * The share of its start the give's response settles within before its weight
 * lets go: the 2 % settling criterion (Ogata, Modern Control Engineering).
 */
const SETTLED: number = 0.02;
