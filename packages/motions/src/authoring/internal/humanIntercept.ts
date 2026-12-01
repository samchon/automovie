import {
  AutoMovieEngineMath,
  AutoMovieEngineMotionOscillator,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanModifier,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanRefusalRange,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionOscillator,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../AutoMovieMotionHumanVariation";

/*
 * The solver behind `AutoMovieMotionHumanIntercept`: the meeting of a hand and
 * a flying prop, and the give after it.
 *
 * Invariants a change must keep:
 * - The flight is read once per solve, from the prop reader's flight search
 *   (`flightApproach`), which leaves this action's catching hands out of what
 *   the prop meets; the plain `frame` would show the ball deflected by the
 *   carrier's own hand.
 * - A hand can meet the prop at a second when the reach owner finds the
 *   prop's near surface within the palm's reach under the defaults' margin
 *   (`AutoMovieMotionHumanReach.measure`), and the aimed movement over the
 *   palm's travel to it, at the performer's skill
 *   (`AutoMovieMotionHumanVariation.accuracy`), fits in the seconds since the
 *   action's start. Nothing is clamped: a meeting outside either bound is
 *   refused.
 * - The earliest meeting is bracketed on a fixed grid of `STEP` and closed by
 *   bisection on the yes-or-no condition, so the result is the same for every
 *   caller and never depends on a seed.
 */
export namespace humanIntercept {
  export function solve(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.ISolve,
  ): IAutoMovieMotionHumanIntercept.IIntercept {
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

  export function give<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanIntercept.IGive<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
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
    // The give holds its full weight and lets go over the response's settling
    // time, or over the whole window when that is shorter, so the weight's
    // fall meets a hand already back at rest within `SETTLED` of its peak.
    const influence: IAutoMovieMotionInfluence = {
      from,
      to,
      rise: 0,
      fall: Math.min(
        to - from,
        AutoMovieEngineMotionOscillator.settling({ ...spring, share: SETTLED }),
      ),
      peak: 1,
    };
    const modifier: IAutoMovieMotionHumanModifier = {
      name: `intercept.give ${props.sides.join("+")} ${from}`,
      stage: "contact",
      channels: props.sides.map(
        (side: AutoMovieHumanSide): "leftArm" | "rightArm" => `${side}Arm`,
      ),
      influence,
      prepare: (prepare: IAutoMovieMotionHumanModifier.IPrepare): void => {
        // The give moves the hands' goals, so a hand must hold one at the
        // meeting: a grip or a reach the law placed there.
        const limbs: IAutoMovieMotionHumanPosture["limbs"] =
          prepare.before(from).limbs;
        props.sides.forEach((side: AutoMovieHumanSide, i: number): void => {
          if (limbs[`${side}Arm`] === undefined)
            throw new AutoMovieMotionHumanRefusal({
              kind: "parameter",
              axis: `sides[${i}]`,
              value: side,
              reason: `the ${side} hand holds no goal at the meeting, so it has nothing to give with`,
              fix: "give only with the hands a grip or a reach places at the contact",
            });
        });
      },
      write: (
        write: IAutoMovieMotionHumanModifier.IWrite,
      ): IAutoMovieMotionHumanPosture => {
        const elapsed: number = write.seconds - from;
        if (elapsed <= 0) return write.posture;
        const shift: IAutoMovieVector3 =
          AutoMovieEngineMotionOscillator.advance({
            ...spring,
            state: { value: ZERO, rate },
            seconds: elapsed,
          }).value;
        const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
          ...write.posture.limbs,
        };
        for (const side of props.sides) {
          const goal: IAutoMovieHumanLimbGoal | undefined = limbs[`${side}Arm`];
          if (goal === undefined) continue;
          limbs[`${side}Arm`] = {
            ...goal,
            point: AutoMovieEngineVector3.add(
              goal.point,
              goal.on === undefined
                ? shift
                : // A goal riding a bone is stated in that bone's frame.
                  AutoMovieEngineQuaternion.rotateVector(
                    AutoMovieEngineQuaternion.inverse(
                      AutoMovieMotionHumanFrame.at(context, {
                        target: { type: "link", link: goal.on },
                        seconds: write.seconds,
                        before: write.before,
                      }).rotation,
                    ),
                    shift,
                  ),
            ),
          };
        }
        return { ...write.posture, limbs };
      },
    };
    return {
      primitives: [],
      modifiers: [modifier],
      events: [
        {
          name: "secured",
          share: Math.min(1, (from + turn.seconds) / props.phases.duration),
        },
      ],
      claims: [],
      // The meeting's own reads travel with the give that follows it.
      defaults: [...props.intercept.defaults, ...uses],
      variations: props.intercept.variations,
      leans: [],
      attachments: [],
    };
  }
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
