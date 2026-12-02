import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionOscillator,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRefusalRange,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionOscillator,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanBend } from "./AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
import type { IHumanLimbBeneath } from "./internal/IHumanLimbBeneath";
import type { IHumanLimbBeneathGoal } from "./internal/IHumanLimbBeneathGoal";
import { prepareHumanLimbBeneath } from "./internal/humanLimbBeneath";
import { prepareHumanLimbBeneathGoal } from "./internal/humanLimbBeneathGoal";
import { prepareHumanNaturalBend } from "./internal/humanNaturalBend";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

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
   * spare.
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
   *   a second the reach can make, or stand closer.
   */
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISolve,
  ): IAutoMovieMotionHumanIntercept.IIntercept {
    if (props.beneath !== undefined)
      return pendingAuthoringMember(
        "AutoMovieMotionHumanIntercept.solve with beneath",
        [context, props],
      );
    const flight: IFlight = read(context, props);
    // A catching arm meets the prop with the elbow kept bent at least the
    // defaults' margin, so it has room left to give.
    const bent: IAutoMovieMotionHumanDefault.INumbered = defaulted(
      context,
      "reach.margin",
    );
    const defaults: IAutoMovieMotionHumanDefault.IUse[] = [bent.use];
    const margin: IAutoMovieMotionGoal.IMargin = {
      type: "bend",
      least: bent.value,
    };
    const arms: IArm[] = (props.sides ?? SIDES).map(
      (side: AutoMovieHumanSide): IArm =>
        prepareArm(context, side, flight, margin),
    );
    return props.time === undefined
      ? earliest(props, flight, arms, defaults)
      : pinned(props.time, flight, arms, defaults);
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
   * `give.depth`, so a slow ball gives less. The response is keyed at the
   * meeting, at its turn and where it has settled to 2 % (Ogata 2010, §5-3),
   * those within the window: each key is the hand's goal beneath at that second
   * moved by the response there, in the frame that goal is held in, and the arm
   * is fitted once at each key on the body as the action is entered, its elbow
   * on its natural pole (Kim, Li, Milutinović and Rosen 2012). The held prop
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
      props.end === undefined
        ? props.phases.end
        : props.phases.time(props.end);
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
    const held: IHeld[] = props.sides.map(
      (side: AutoMovieHumanSide, i: number): IHeld =>
        prepareHeldAt(context, side, i)(start),
    );
    return prepareHumanPart({
      tracks: held.map(
        (hand: IHeld): IAutoMovieMotionHumanPreparedLimb => {
          const given: (props: {
            t: number;
            first: boolean;
            shift: IAutoMovieVector3;
          }) => IHumanLimbKey = prepareGiven(context, hand);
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
              (t: number): IHumanLimbKey =>
                given({
                  t,
                  first: t === start,
                  shift: advance(t - start).value,
                }),
            ),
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
          ratio: Math.min(1, (start + turn.time) / props.phases.end),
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
   * Take a moving prop out of its flight: the approach, the closure, the give
   * and the hold that follows.
   *
   * Use it after `solve`, with the phases laid so `at` falls on its second. Use
   * `AutoMovieMotionHumanGrip.on` for a prop at rest,
   * `AutoMovieMotionHumanCustody.receive` for a handed one and
   * `AutoMovieMotionHumanCustody.strike` to send it back.
   *
   * The hands open on the way, meet the prop at its velocity, close by `at` and
   * give along it as `give` does.
   *
   * Result: the catching arms and hands, the hold from `at`, and the events
   * `caught` at `at` and `secured` where the give turns back. It reports the
   * meeting's defaults and skill ranges and the give's defaults.
   *
   * Skill sets the approach's time and the hand's opening. The seed changes
   * nothing: the catch lies on the meeting's point.
   *
   * Modeled on MoveIt `AttachedBody` (`moveit_core/robot_state/src/attached_body.cpp`
   * at 5399d2990c1836fbb4ec9b77d08b9d6cb10b3a4b).
   *
   * @param context The occurrence's context.
   * @param props The prop, the hands, the meeting and the instants.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `at`) when `at` is
   *   not the meeting's second, with that second: lay the phases on it.
   *   `affordance` (axis `prop`) for a prop the hand cannot close on: use both
   *   hands. `channel` (axis `sides[i]`) for a hand already holding: free it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function take<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ITake<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    return pendingAuthoringMember(
      "AutoMovieMotionHumanIntercept.take",
      [context, props],
    );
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
 * One key of the give: the held goal at the second, moved by the response's
 * shift there in the frame the goal is held in, its elbow on the natural pole
 * of the moved wrist on the entry body.
 */
function prepareGiven(
  context: IAutoMovieMotionHumanActionContext,
  hand: IHeld,
): (props: {
  t: number;
  first: boolean;
  shift: IAutoMovieVector3;
}) => IHumanLimbKey {
  const hanging: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    hand.side,
  )(context.entry.posture);
  const goalOf: (t: number) => IHumanLimbBeneathGoal =
    prepareHumanLimbBeneathGoal(context, hand.beneath);
  const natural: (wrist: IAutoMovieVector3) => IAutoMovieVector3 | null =
    prepareHumanNaturalBend(context, hand.side);
  return (props): IHumanLimbKey => {
    const held: IHumanLimbBeneathGoal = goalOf(props.t);
    const frame: IAutoMovieRigidTransform | undefined = held.frame;
    // The hanging arm's bend where the natural pole is undefined: a catch
    // declares no pole of its own.
    const bend: IAutoMovieVector3 =
      natural(AutoMovieEngineVector3.add(held.world, props.shift)) ?? hanging;
    return {
      // The hand leaves the meeting moving, so it passes through its first key;
      // the response is at rest at its turn and once it has settled.
      type: props.first ? "pass" : "stop",
      time: props.t,
      goal: {
        point: AutoMovieEngineVector3.add(
          held.point,
          frame === undefined
            ? props.shift
            : AutoMovieEngineRigidTransform.prepareLocalDirection(frame)(
                props.shift,
              ),
        ),
        rotation: held.rotation,
        bend:
          frame === undefined
            ? bend
            : AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(bend),
      },
      pose: context.entry.pose,
      ...(frame === undefined ? {} : { frame }),
    };
  };
}

/*
 * The part of one launch the solve reads: its action-local span, the prop's
 * contact point on it and the prop's width across the hand.
 */
interface IFlight {
  launch: IAutoMovieMotionPropLaunch;
  start: number;
  end: number;
  width: number;
  point(t: number): IAutoMovieVector3;
}

/*
 * One hand that may meet the prop, read at a second.
 */
interface IArm {
  side: AutoMovieHumanSide;
  read(t: number): IReading;
}

/*
 * A hand's reach of the prop at a second: the room to spare (negative beyond
 * reach), the palm's travel from its entry place to the prop's near surface,
 * the aimed movement's time over it and the skill ranges that time read.
 */
interface IReading {
  slack: number;
  travel: number;
  needed: number;
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/*
 * One hand's meeting: its second and the hand's reading there.
 */
interface ICandidate {
  arm: IArm;
  time: number;
  reading: IReading;
}

function read(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISolve,
): IFlight {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
  if (
    reader.prop.fixed === true ||
    reader.prop.worn !== undefined ||
    reader.prop.motion !== undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "only a portable prop moved by its launch can be met in flight",
      fix: "intercept a thrown, kicked or struck prop",
    });
  const launchAt: IAutoMovieMotionHumanPropReader["launchAt"] = reader.launchAt;
  if (launchAt === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "the prop's reader tracks no flights",
      fix: "intercept the prop inside a performance that places its launches",
    });
  function film(t: number): number {
    return context.offset + t;
  }
  const lo: number = Math.min(props.start, props.time ?? props.start);
  const hi: number = Math.max(props.end, props.time ?? props.end);
  const launch: IAutoMovieMotionPropLaunch = launched(context, props);
  const owner: NonNullable<IAutoMovieMotionHumanPropReader["launchAt"]> =
    launchAt;
  function owns(t: number): boolean {
    return owner(film(t)) === launch;
  }
  // The flight's span inside [lo, hi]: the first grid second the launch owns
  // the prop and the first after it that it no longer does, each boundary
  // closed by bisection on the reader's custody.
  const count: number = Math.ceil((hi - lo) / STEP);
  function grid(i: number): number {
    return Math.min(hi, lo + i * STEP);
  }
  let first: number = -1;
  for (let i: number = 0; i <= count && first < 0; ++i)
    if (owns(grid(i))) first = i;
  if (first < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "from",
      value: props.start,
      reason: `the launch read never carries ${props.prop} between ${lo.toFixed(3)} and ${hi.toFixed(3)} s`,
      fix: "place the window over the prop's flight from the partner's release",
    });
  let last: number = first;
  while (last < count && owns(grid(last + 1))) ++last;
  const start: number =
    first === 0
      ? lo
      : AutoMovieEngineMath.bracketedBisection(
          owns,
          grid(first),
          grid(first - 1),
          TOLERANCE,
        ) + TOLERANCE;
  const end: number =
    last === count
      ? hi
      : AutoMovieEngineMath.bracketedBisection(
          owns,
          grid(last),
          grid(last + 1),
          TOLERANCE,
        ) - TOLERANCE;
  const approach: IAutoMovieMotionHumanPropReader.IFlightApproach | undefined =
    reader.flightApproach?.(film(end), film(start));
  const sample: (t: number) => IAutoMovieRigidTransform =
    approach !== undefined && approach.launch === launch
      ? (t: number): IAutoMovieRigidTransform => approach.sample(film(t))
      : (t: number): IAutoMovieRigidTransform => reader.frame(film(t));
  const sphere: IAutoMovieMotionPropLaunch.ISphere | undefined = launch.sphere;
  return {
    launch,
    start,
    end,
    width:
      sphere !== undefined
        ? 2 * sphere.radius
        : (reader.prop.affordances?.find(
            (affordance: IAutoMovieAffordance): boolean =>
              affordance.aperture !== undefined,
          )?.aperture ?? 0),
    point: (t: number): IAutoMovieVector3 => {
      const frame: IAutoMovieRigidTransform = sample(t);
      return sphere === undefined
        ? frame.position
        : AutoMovieEngineVector3.add(
            frame.position,
            AutoMovieEngineQuaternion.rotateVector(
              frame.rotation,
              sphere.centre,
            ),
          );
    },
  };
}

/*
 * The launch the solve reads: the throwing action's one launch of the prop.
 */
function launched(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanIntercept.ISolve,
): IAutoMovieMotionPropLaunch {
  const source: IAutoMovieMotionHumanPlacedAction = context.action(
    props.anchor,
  );
  const launches: readonly IAutoMovieMotionPropLaunch[] =
    source.motion.launches.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.prop === props.prop,
    );
  if (launches.length !== 1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "anchor",
      value: props.anchor,
      reason: `the throwing action publishes ${launches.length} launches of ${props.prop}, not one`,
      fix: "name, in anchor, the action that releases the prop",
    });
  return launches[0]!;
}

/*
 * A hand read through the reach owner: the palm measured to the prop's centre
 * within the margin (`AutoMovieMotionHumanReach.measure`), half the prop's
 * width added to the slack and taken off the travel, since the palm meets the
 * near surface; and the aimed movement's time over that travel at the
 * performer's skill (`AutoMovieMotionHumanVariation.accuracy`).
 */
function prepareArm(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  flight: IFlight,
  margin: IAutoMovieMotionGoal.IMargin,
): IArm {
  const half: number = flight.width / 2;
  return {
    side,
    read: (t: number): IReading => {
      const measured: IAutoMovieMotionHumanReach.IMeasured =
        AutoMovieMotionHumanReach.prepareMeasure(context, {
          limb: side === "left" ? "leftArm" : "rightArm",
          side,
          target: {
            type: "world",
            transform: { position: flight.point(t), rotation: IDENTITY },
          },
          effector: { type: "hand", side, surface: "palm" },
          margin,
        })(t);
      const travel: number = Math.max(0, measured.travel - half);
      const accurate: IAutoMovieMotionHumanVariation.IAccurate =
        AutoMovieMotionHumanVariation.accuracy(context, {
          distance: travel,
          target: flight.width,
        });
      return {
        slack: measured.slack + half,
        travel,
        needed: accurate.duration,
        uses: accurate.uses,
      };
    },
  };
}

/*
 * Whether a hand meets the prop by its reading at a second.
 */
function meets(reading: IReading, t: number): boolean {
  return reading.slack >= 0 && t >= reading.needed;
}

/*
 * A hand's first meeting between two seconds: the first grid second it meets
 * the prop at, its boundary closed by bisection.
 */
function first(hand: IArm, lo: number, hi: number): ICandidate | undefined {
  const count: number = Math.ceil((hi - lo) / STEP);
  let previous: number = lo;
  for (let i: number = 0; i <= count; ++i) {
    const time: number = Math.min(hi, lo + i * STEP);
    const reading: IReading = hand.read(time);
    if (!meets(reading, time)) {
      previous = time;
      continue;
    }
    if (i !== 0) {
      // The boundary between the last miss and this meeting; the
      // bisection returns its missing side, a tolerance short of it.
      const closer: number =
        AutoMovieEngineMath.bracketedBisection(
          (t: number): boolean => meets(hand.read(t), t),
          time,
          previous,
          TOLERANCE,
        ) + TOLERANCE;
      if (closer < time) {
        const closed: IReading = hand.read(closer);
        if (meets(closed, closer))
          return { arm: hand, time: closer, reading: closed };
      }
    }
    return { arm: hand, time, reading };
  }
  return undefined;
}

function earliest(
  props: IAutoMovieMotionHumanIntercept.ISolve,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  const lo: number = Math.max(props.start, flight.start);
  const hi: number = Math.min(props.end, flight.end);
  const candidates: readonly (ICandidate | undefined)[] =
    lo <= hi
      ? arms.map((hand: IArm): ICandidate | undefined => first(hand, lo, hi))
      : [];
  const chosen: ICandidate | undefined = candidates.reduce<
    ICandidate | undefined
  >(
    (
      best: ICandidate | undefined,
      next: ICandidate | undefined,
    ): ICandidate | undefined =>
      next !== undefined &&
      (best === undefined ||
        next.time < best.time ||
        (next.time === best.time && next.reading.slack > best.reading.slack))
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "from",
      value: props.start,
      feasible: span(flight, arms),
      reason: `${props.prop}'s path never comes within reach of ${arms.map((hand: IArm): string => `the ${hand.side} hand`).join(" or ")} in time between ${props.start.toFixed(3)} and ${props.end.toFixed(3)} s`,
      fix: "widen the window to the seconds a reach could meet it, or stand on the prop's path",
    });
  return meeting(flight, chosen, defaults);
}

function pinned(
  t: number,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  if (t < flight.start || t > flight.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: t,
      feasible: {
        kind: "range",
        minimum: flight.start,
        maximum: flight.end,
        unit: "s",
      },
      reason: `the prop is not on this flight at ${t.toFixed(3)} s`,
      fix: "pin the meeting to a second while the prop is in flight",
    });
  const candidates: ICandidate[] = arms.map(
    (hand: IArm): ICandidate => ({
      arm: hand,
      time: t,
      reading: hand.read(t),
    }),
  );
  const able: ICandidate[] = candidates.filter(
    (candidate: ICandidate): boolean => meets(candidate.reading, t),
  );
  const chosen: ICandidate | undefined = able.reduce<ICandidate | undefined>(
    (best: ICandidate | undefined, next: ICandidate): ICandidate =>
      best === undefined || next.reading.slack > best.reading.slack
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined) {
    const nearest: ICandidate = candidates.reduce(
      (best: ICandidate, next: ICandidate): ICandidate =>
        next.reading.slack > best.reading.slack ? next : best,
    );
    const short: number = -nearest.reading.slack;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: t,
      feasible: span(flight, arms),
      reason:
        short > 0
          ? `at ${t.toFixed(3)} s the prop passes ${short.toFixed(3)} m beyond the ${nearest.arm.side} hand's reach`
          : `at ${t.toFixed(3)} s a reach to the prop needs ${nearest.reading.needed.toFixed(3)} s from the entry pose`,
      fix: "pin the meeting to a second the reach can make, or stand closer to the prop's path",
    });
  }
  return meeting(flight, chosen, defaults);
}

function meeting(
  flight: IFlight,
  met: ICandidate,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  const before: number = Math.max(flight.start, met.time - VELOCITY_STEP);
  const after: number = Math.min(flight.end, met.time + VELOCITY_STEP);
  return {
    time: met.time,
    point: flight.point(met.time),
    side: met.arm.side,
    velocity:
      after > before
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(
              flight.point(after),
              flight.point(before),
            ),
            1 / (after - before),
          )
        : ZERO,
    reach: met.reading.travel,
    width: flight.width,
    defaults,
    variations: met.reading.uses,
  };
}

/*
 * The seconds of the flight at which some hand could meet the prop, on the
 * bracketing grid; none when no second can.
 */
function span(
  flight: IFlight,
  arms: readonly IArm[],
): IAutoMovieMotionHumanRefusalRange | null {
  let opening: number | null = null;
  let closing: number | null = null;
  const count: number = Math.ceil((flight.end - flight.start) / STEP);
  for (let i: number = 0; i <= count; ++i) {
    const t: number = Math.min(flight.end, flight.start + i * STEP);
    if (arms.some((hand: IArm): boolean => meets(hand.read(t), t))) {
      if (opening === null) opening = t;
      closing = t;
    }
  }
  return opening === null
    ? null
    : { kind: "range", minimum: opening, maximum: closing, unit: "s" };
}

function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
): IAutoMovieMotionHumanDefault.INumbered {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  // Every give key holds a number; only the recourse ladder holds a list.
  return {
    value: typeof valued.value === "number" ? valued.value : 0,
    use: valued.use,
  };
}

/*
 * Both hands, in the order a tie is broken by.
 */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/*
 * The bracketing grid, seconds: 240 Hz, finer than a ball crossing a hand's
 * reach at court or field speeds (a 30 m/s ball travels 0.125 m per step).
 */
const STEP: number = 1 / 240;

/*
 * The width, seconds, the meeting's boundary is closed to.
 */
const TOLERANCE: number = 1e-6;

/*
 * The half-width of the central difference read for the incoming velocity,
 * seconds.
 */
const VELOCITY_STEP: number = 1e-3;

/*
 * The share of its start the give's response settles within before its weight
 * lets go: the 2 % settling criterion (Ogata, Modern Control Engineering).
 */
const SETTLED: number = 0.02;

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
