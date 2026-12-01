import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineMath,
  AutoMovieEngineMotionOscillator,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRefusalRange,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionOscillator,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import {
  readPreparedRotation,
  readPreparedVector,
} from "../perform/internal/readPreparedCurve";
import { poseBones } from "../posture/internal/poseBones";
import { AutoMovieMotionHumanBend } from "./AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";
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
    const defaults: IAutoMovieMotionHumanDefault.IUse[] = [];
    const margin: IAutoMovieMotionGoal.IMargin = {
      type: "bend",
      least: defaulted(context, "reach.margin", defaults),
    };
    const arms: IArm[] = (props.sides ?? SIDES).map(
      (side: AutoMovieHumanSide): IArm => arm(context, side, flight, margin),
    );
    return props.at === undefined
      ? earliest(props, flight, arms, defaults)
      : pinned(props.at, flight, arms, defaults);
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
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const spring: IAutoMovieMotionOscillator.ISpring = {
      frequency: defaulted(context, "give.frequency", uses),
      damping: defaulted(context, "give.damping", uses),
    };
    const depth: number = defaulted(context, "give.depth", uses);
    const turn: IAutoMovieMotionOscillator.IPeak =
      AutoMovieEngineMotionOscillator.peak(spring);
    const from: number = props.intercept.seconds;
    const to: number =
      props.until === undefined
        ? props.phases.duration
        : props.phases.at(props.until);
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "until",
        value: props.until,
        feasible: {
          kind: "range",
          minimum: from,
          maximum: props.phases.duration,
          unit: "s",
          open: "minimum",
        },
        reason: `the give ends at ${to.toFixed(3)} s, not after the meeting at ${from.toFixed(3)} s`,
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
            Math.min(speed, depth / turn.reach) / speed,
          );
    const settled: number = AutoMovieEngineMotionOscillator.settling({
      ...spring,
      share: SETTLED,
    });
    // The response keyed at the meeting, at its turn (a stop: its rate is
    // zero there) and where it has settled, those inside the window.
    const times: number[] = [from, from + turn.seconds, from + settled].filter(
      (seconds: number, i: number, all: number[]): boolean =>
        seconds <= to && (i === 0 || seconds > all[i - 1]!),
    );
    // The give holds its full weight and lets go over the response's settling
    // time, or over the whole window when that is shorter, so the weight's
    // fall meets a hand already back at rest within `SETTLED` of its peak.
    const release: number = to - Math.min(to - from, settled);
    const weight: AutoMovieEngineMotionKeyCurve.IKey[] = [
      { time: from, value: 1 },
      ...(release > from ? [{ time: release, value: 1 }] : []),
      { time: to, value: 0 },
    ].map(
      (key: { time: number; value: number }): AutoMovieEngineMotionKeyCurve.IKey => ({
        type: "stop",
        ...key,
      }),
    );
    const held: IHeld[] = props.sides.map(
      (side: AutoMovieHumanSide, i: number): IHeld =>
        heldAt(context, side, i, from),
    );
    return prepareHumanPart({
      tracks: held.map(
        (hand: IHeld): IAutoMovieMotionHumanPreparedLimb =>
          prepareHumanLimbTrack({
            from,
            to,
            weight,
            body: context.body,
            limb: hand.track.limb,
            ...(hand.input === undefined ? {} : { input: hand.input.name }),
            keys: times.map(
              (seconds: number): prepareHumanLimbTrack.IKey =>
                given(context, hand, {
                  seconds,
                  first: seconds === from,
                  shift: AutoMovieEngineMotionOscillator.advance({
                    ...spring,
                    state: { value: ZERO, rate },
                    seconds: seconds - from,
                  }).value,
                }),
            ),
            command: "AutoMovieMotionHumanIntercept.give",
            ...(context.work === undefined ? {} : { work: context.work }),
          }),
      ),
      inputs: held.flatMap(
        (hand: IHeld): IAutoMovieMotionHumanPreparedInput[] =>
          hand.input === undefined ? [] : [hand.input],
      ),
      events: [
        {
          name: "secured",
          share: Math.min(1, (from + turn.seconds) / props.phases.duration),
        },
      ],
      // The meeting's own reads travel with the give that follows it.
      defaults: [...props.intercept.defaults, ...uses],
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
 * A hand's goal a part beneath holds at the meeting: the last limb track of
 * its arm that writes then, and the live input its goal is held in.
 */
interface IHeld {
  side: AutoMovieHumanSide;
  track: IAutoMovieMotionHumanPreparedLimb;
  input?: IAutoMovieMotionHumanPreparedInput;
}

/*
 * The goal the parts beneath hold for a hand at the meeting, or the refusal
 * of a hand none places there.
 */
function heldAt(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  index: number,
  seconds: number,
): IHeld {
  const parts: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  const track: IAutoMovieMotionHumanPreparedLimb | undefined = parts
    .flatMap(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): readonly IAutoMovieMotionHumanPreparedTrack[] => part.tracks,
    )
    .filter(
      (
        track: IAutoMovieMotionHumanPreparedTrack,
      ): track is IAutoMovieMotionHumanPreparedLimb =>
        track.type === "limb" &&
        track.limb === `${side}Arm` &&
        track.from <= seconds &&
        seconds <= track.to,
    )
    .at(-1);
  if (track === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `sides[${index}]`,
      value: side,
      reason: `no part beneath holds the ${side} hand's goal at the meeting, so it has nothing to give with`,
      fix: "give only with the hands a grip or a reach beneath places at the contact",
    });
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    track.input === undefined
      ? undefined
      : parts
          .flatMap(
            (
              part: IAutoMovieMotionHumanPreparedPart,
            ): readonly IAutoMovieMotionHumanPreparedInput[] => part.inputs,
          )
          .find(
            (input: IAutoMovieMotionHumanPreparedInput): boolean =>
              input.name === track.input,
          );
  return { side, track, ...(input === undefined ? {} : { input }) };
}

/*
 * One key of the give: the held goal at the second, moved by the response's
 * shift there in the frame the goal is held in, its elbow on the natural pole
 * of the moved wrist on the entry body.
 */
function given(
  context: IAutoMovieMotionHumanActionContext,
  hand: IHeld,
  props: { seconds: number; first: boolean; shift: IAutoMovieVector3 },
): prepareHumanLimbTrack.IKey {
  const frame: IAutoMovieRigidTransform | undefined =
    hand.input === undefined
      ? undefined
      : AutoMovieMotionHumanFrame.at(context, {
          target: hand.input.target,
          seconds: props.seconds - (hand.input.delay ?? 0),
        });
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    readPreparedVector(hand.track.position, props.seconds),
    frame === undefined
      ? props.shift
      : AutoMovieEngineRigidTransform.localDirection(frame, props.shift),
  );
  const bend: IAutoMovieVector3 = naturalBend(
    context,
    hand.side,
    frame === undefined ? point : AutoMovieEngineRigidTransform.point(frame, point),
  );
  return {
    // The hand leaves the meeting moving, so it passes through its first key;
    // the response is at rest at its turn and once it has settled.
    type: props.first ? "pass" : "stop",
    time: props.seconds,
    goal: {
      point,
      rotation: readPreparedRotation(hand.track.rotation, props.seconds),
      bend:
        frame === undefined
          ? bend
          : AutoMovieEngineRigidTransform.localPoint(frame, bend),
    },
    pose: context.entry.pose,
    ...(frame === undefined ? {} : { frame }),
  };
}

/*
 * The elbow's bend toward the natural pole of a free reach to a wrist (Kim,
 * Li, Milutinović and Rosen 2012), from the shoulder and the head on the entry
 * body; the hanging arm's bend where that pole is undefined.
 */
function naturalBend(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  wrist: IAutoMovieVector3,
): IAutoMovieVector3 {
  const shoulder: AutoMovieHumanoidBone = `${side}UpperArm`;
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(
      context.body,
      context.entry.pose,
      undefined,
      new Set<AutoMovieHumanoidBone>(["head", shoulder]),
    );
  const root: IAutoMovieVector3 = bones.get(shoulder)!.worldPosition;
  const pole: IAutoMovieVector3 | null = AutoMovieEngineHingedArmSwivel.natural(
    root,
    wrist,
    bones.get("head")!.worldPosition,
  );
  return pole === null
    ? AutoMovieMotionHumanBend.hang(context.body, context.entry.posture, side)
    : AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.lerp(root, wrist, 0.5),
        pole,
      );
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
  point(seconds: number): IAutoMovieVector3;
}

/*
 * One hand that may meet the prop, read at a second.
 */
interface IArm {
  side: AutoMovieHumanSide;
  read(seconds: number): IReading;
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
 * One hand's earliest meeting.
 */
interface ICandidate {
  arm: IArm;
  seconds: number;
  slack: number;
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
  const film: (seconds: number) => number = (seconds: number): number =>
    context.start + seconds;
  const lo: number = Math.min(props.from, props.at ?? props.from);
  const hi: number = Math.max(props.to, props.at ?? props.to);
  const launch: IAutoMovieMotionPropLaunch = launched(context, props);
  const owns: (seconds: number) => boolean = (seconds: number): boolean =>
    launchAt(film(seconds)) === launch;
  // The flight's span inside [lo, hi]: the first grid second the launch owns
  // the prop and the first after it that it no longer does, each boundary
  // closed by bisection on the reader's custody.
  const count: number = Math.ceil((hi - lo) / STEP);
  const grid: (i: number) => number = (i: number): number =>
    Math.min(hi, lo + i * STEP);
  let first: number = -1;
  for (let i: number = 0; i <= count && first < 0; ++i)
    if (owns(grid(i))) first = i;
  if (first < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "from",
      value: props.from,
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
  const sample: (seconds: number) => IAutoMovieRigidTransform =
    approach !== undefined && approach.launch === launch
      ? (seconds: number): IAutoMovieRigidTransform =>
          approach.sample(film(seconds))
      : (seconds: number): IAutoMovieRigidTransform =>
          reader.frame(film(seconds));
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
    point: (seconds: number): IAutoMovieVector3 => {
      const frame: IAutoMovieRigidTransform = sample(seconds);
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
    source.plan.launches?.filter(
      (launch: IAutoMovieMotionPropLaunch): boolean =>
        launch.prop === props.prop,
    ) ?? [];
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
function arm(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  flight: IFlight,
  margin: IAutoMovieMotionGoal.IMargin,
): IArm {
  return {
    side,
    read: (seconds: number): IReading => {
      const measured: IAutoMovieMotionHumanReach.IMeasured =
        AutoMovieMotionHumanReach.measure(context, {
          limb: side === "left" ? "leftArm" : "rightArm",
          side,
          target: {
            type: "world",
            transform: { position: flight.point(seconds), rotation: IDENTITY },
          },
          seconds,
          effector: { type: "hand", side, surface: "palm" },
          margin,
        });
      const travel: number = Math.max(0, measured.travel - flight.width / 2);
      const accurate: IAutoMovieMotionHumanVariation.IAccurate =
        AutoMovieMotionHumanVariation.accuracy(context, {
          distance: travel,
          target: flight.width,
        });
      return {
        slack: measured.slack + flight.width / 2,
        travel,
        needed: accurate.seconds,
        uses: accurate.uses,
      };
    },
  };
}

function slack(hand: IArm, seconds: number): number {
  return hand.read(seconds).slack;
}

function meets(hand: IArm, seconds: number): boolean {
  const reading: IReading = hand.read(seconds);
  return reading.slack >= 0 && seconds >= reading.needed;
}

function earliest(
  props: IAutoMovieMotionHumanIntercept.ISolve,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  const lo: number = Math.max(props.from, flight.start);
  const hi: number = Math.min(props.to, flight.end);
  const candidates: ICandidate[] = [];
  if (lo <= hi)
    for (const hand of arms) {
      const holds: (seconds: number) => boolean = (seconds: number): boolean =>
        meets(hand, seconds);
      const count: number = Math.ceil((hi - lo) / STEP);
      let previous: number = lo;
      for (let i: number = 0; i <= count; ++i) {
        const seconds: number = Math.min(hi, lo + i * STEP);
        if (!holds(seconds)) {
          previous = seconds;
          continue;
        }
        let found: number = seconds;
        if (i !== 0) {
          // The boundary between the last miss and this meeting; the
          // bisection returns its missing side, a tolerance short of it.
          const closer: number =
            AutoMovieEngineMath.bracketedBisection(
              holds,
              seconds,
              previous,
              TOLERANCE,
            ) + TOLERANCE;
          if (closer < seconds && holds(closer)) found = closer;
        }
        candidates.push({
          arm: hand,
          seconds: found,
          slack: slack(hand, found),
        });
        break;
      }
    }
  const chosen: ICandidate | undefined = candidates.reduce<
    ICandidate | undefined
  >(
    (best: ICandidate | undefined, next: ICandidate): ICandidate =>
      best === undefined ||
      next.seconds < best.seconds ||
      (next.seconds === best.seconds && next.slack > best.slack)
        ? next
        : best,
    undefined,
  );
  if (chosen === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "from",
      value: props.from,
      feasible: span(flight, arms),
      reason: `${props.prop}'s path never comes within reach of ${arms.map((hand: IArm): string => `the ${hand.side} hand`).join(" or ")} in time between ${props.from.toFixed(3)} and ${props.to.toFixed(3)} s`,
      fix: "widen the window to the seconds a reach could meet it, or stand on the prop's path",
    });
  return meeting(flight, chosen.arm, chosen.seconds, defaults);
}

function pinned(
  at: number,
  flight: IFlight,
  arms: readonly IArm[],
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  if (at < flight.start || at > flight.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: at,
      feasible: {
        kind: "range",
        minimum: flight.start,
        maximum: flight.end,
        unit: "s",
      },
      reason: `the prop is not on this flight at ${at.toFixed(3)} s`,
      fix: "pin the meeting to a second while the prop is in flight",
    });
  const able: IArm[] = arms.filter((hand: IArm): boolean => meets(hand, at));
  const chosen: IArm | undefined = able.reduce<IArm | undefined>(
    (best: IArm | undefined, next: IArm): IArm =>
      best === undefined || slack(next, at) > slack(best, at) ? next : best,
    undefined,
  );
  if (chosen === undefined) {
    const nearest: IArm = arms.reduce(
      (best: IArm, next: IArm): IArm =>
        slack(next, at) > slack(best, at) ? next : best,
    );
    const short: number = -slack(nearest, at);
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "at",
      value: at,
      feasible: span(flight, arms),
      reason:
        short > 0
          ? `at ${at.toFixed(3)} s the prop passes ${short.toFixed(3)} m beyond the ${nearest.side} hand's reach`
          : `at ${at.toFixed(3)} s a reach to the prop needs ${nearest.read(at).needed.toFixed(3)} s from the entry pose`,
      fix: "pin the meeting to a second the reach can make, or stand closer to the prop's path",
    });
  }
  return meeting(flight, chosen, at, defaults);
}

function meeting(
  flight: IFlight,
  hand: IArm,
  seconds: number,
  defaults: readonly IAutoMovieMotionHumanDefault.IUse[],
): IAutoMovieMotionHumanIntercept.IIntercept {
  const before: number = Math.max(flight.start, seconds - VELOCITY_STEP);
  const after: number = Math.min(flight.end, seconds + VELOCITY_STEP);
  const reading: IReading = hand.read(seconds);
  return {
    seconds,
    point: flight.point(seconds),
    side: hand.side,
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
    reach: reading.travel,
    width: flight.width,
    defaults,
    variations: reading.uses,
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
  let first: number | null = null;
  let last: number | null = null;
  const count: number = Math.ceil((flight.end - flight.start) / STEP);
  for (let i: number = 0; i <= count; ++i) {
    const seconds: number = Math.min(flight.end, flight.start + i * STEP);
    if (arms.some((hand: IArm): boolean => meets(hand, seconds))) {
      first ??= seconds;
      last = seconds;
    }
  }
  return first === null
    ? null
    : { kind: "range", minimum: first, maximum: last, unit: "s" };
}

function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  // Every give key holds a number; only the recourse ladder holds a list.
  return typeof valued.value === "number" ? valued.value : 0;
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
