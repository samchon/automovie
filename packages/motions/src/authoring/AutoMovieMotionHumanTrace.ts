import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanTrace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTarget } from "../compose/internal/AutoMovieMotionHumanArmTarget";
import { HumanTracePath } from "../compose/internal/HumanTracePath";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import type { HumanKnotTiming } from "../posture/internal/HumanKnotTiming";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";

/**
 * Moves a hand surface along a path: writing, wiping, sawing, stirring, a
 * swipe across a screen, a sleeve drawn along an arm.
 *
 * Use `along` for a hand that is already on the path's start when the window
 * opens. For a hand that must first reach the path and leave it afterwards, use
 * `AutoMovieMotionHumanReach.arm` with a goal stage at {@link start} followed by
 * a `trace` stage: one trajectory then joins the approach, the path and the
 * return with matched rates. For a stroke repeated back and forth, use
 * `AutoMovieMotionHumanRepeat`.
 *
 * The path is the minimum-jerk path through its points, at rest at both ends
 * (Flash and Hogan 1985, J Neurosci 5:1688), timed by time-optimal path
 * parameterisation under the hand's rate limits (TOPP-RA, Pham and Pham 2018,
 * IEEE T-RO 34:645; the defaults keys `trace.velocity` and
 * `trace.acceleration`) and stretched uniformly to fill the window (Hollerbach
 * 1984). A path in a moving frame (a partner's arm, a moving prop) is read at
 * every second, so the hand follows the frame.
 *
 * Variation: none of its own. A path is traced once, so it has no cycles to
 * vary. Its timing varies with its window, a phase length, and its points
 * with the places the law draws them from. A closed path traced over and over
 * is `AutoMovieMotionHumanRepeat.of` with a `trace` stroke, which varies each
 * cycle.
 */
export namespace AutoMovieMotionHumanTrace {
  /**
   * A hand surface moved along a path over a window, the hand held at the turn
   * it had when the window opened.
   *
   * Inputs: `effector` is the hand surface that follows the path (the palm
   * when the surface is absent); `path` is points in `frame`, metres, or a
   * circle in the frame's XZ plane; `frame` is read at every second; `contact`
   * marks the path as lying on the frame's entity, so the part opens a contact
   * window on it; `from` and `to` are the phases' instants the path starts and
   * ends at. A pen-up segment is written as points off the surface (positive
   * Y in the frame).
   *
   * Result: one primitive on the hand's arm channel (`leftArm` or `rightArm`)
   * from `from` to `to`, which places the effector on the path at every
   * second; a `bear` contact window of no load on a site frame's entity over
   * the window when `contact` is given; the defaults `trace.velocity` and
   * `trace.acceleration` reported. The fingers are left to
   * `AutoMovieMotionHumanHand.shape`.
   *
   * @param context The occurrence's context.
   * @param props The phases, the effector, the path, its frame, the contact
   *   and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `effector`) for an
   *   effector that is not a hand surface: hold the prop and trace with the
   *   hand, or use `AutoMovieMotionHumanReach.arm`. `parameter` (axis `to`)
   *   when `to` is not after `from`, or when the window is shorter than the
   *   path's time-optimal timing, with `feasible` the shortest window: lengthen
   *   the phase, or shorten the path. `parameter` (axis `path.points[i]`) for a
   *   point that repeats the one before it, or a polyline of fewer than two
   *   points: remove the repeat. `affordance` (axis `path.radius.site`) for a
   *   circle whose site states no aperture: give the radius in metres. `reach`
   *   (axis `path.points[i]`) for the first point the arm cannot reach from
   *   where the shoulder is when the window opens, with `feasible` the
   *   reachable distance: move the frame or the performer nearer.
   */
  export function along<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IAlong<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    const hand: IAutoMovieMotionHumanEffector.IHand = handOf(props.effector);
    const side: AutoMovieHumanSide = hand.side;
    const surface: IAutoMovieMotionHumanHand.Surface = hand.surface ?? "palm";
    const from: number = props.phases.at(props.from);
    const to: number = props.phases.at(props.to);
    if (!(to > from))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: String(props.to),
        reason: `the path's window ends at ${to.toFixed(3)} s, not after its start at ${from.toFixed(3)} s`,
        fix: "name a closing instant after the opening one",
      });
    const points: IAutoMovieVector3[] = layout(context, props.path, props.frame);
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const timed: HumanTracePath.ITimed = HumanTracePath.time(
      points,
      limits(context, uses),
    );
    if (timed.duration > to - from)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "to",
        value: to - from,
        feasible: {
          kind: "range",
          minimum: timed.duration,
          maximum: null,
          unit: "s",
        },
        reason: `the path needs at least ${timed.duration.toFixed(3)} s at the hand's rate limits, and its window is ${(to - from).toFixed(3)} s`,
        fix: "lengthen the phase the path runs over, or shorten the path",
      });
    // The time-optimal timing stretched uniformly over the window.
    const scale: number = timed.duration / (to - from);
    function local(seconds: number): IAutoMovieVector3 {
      return timed.at((Math.min(to, Math.max(from, seconds)) - from) * scale);
    }
    const limb: "leftArm" | "rightArm" = `${side}Arm`;
    let held: IHeld | undefined;
    function hold(before: IAutoMovieMotionHumanPrimitive.Reader): IHeld {
      if (held !== undefined) return held;
      held = holdAt(context, props.frame, side, surface, points, from, before);
      return held;
    }
    const primitive: IAutoMovieMotionHumanPrimitive = {
      channels: [limb],
      from,
      to,
      ...(props.contact === undefined
        ? {}
        : { contacts: contacts(props.frame, side, from, to, props.phases.duration) }),
      prepare: (before: IAutoMovieMotionHumanPrimitive.Reader): void => {
        hold(before);
      },
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        before?: IAutoMovieMotionHumanPrimitive.Reader,
      ): IAutoMovieMotionHumanPosture => {
        const kept: IHeld = hold(before ?? ((): IAutoMovieMotionHumanPosture => posture));
        const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(
          context,
          {
            target: props.frame,
            seconds,
            ...(before === undefined ? {} : { before: (s: number) => before(s) }),
          },
        );
        return {
          ...posture,
          limbs: {
            ...posture.limbs,
            [limb]: AutoMovieMotionHumanArmTarget.goal(context.body, side, {
              surface,
              shape: "relaxed",
              point: place(frame, local(seconds)),
              rotation: AutoMovieEngineQuaternion.multiply(
                frame.rotation,
                kept.rotation,
              ),
              bend: place(frame, kept.elbow),
              offset: kept.offset,
            }),
          },
        };
      },
    };
    return {
      primitives: [primitive],
      modifiers: [],
      events: [],
      claims: [],
      defaults: uses,
      leans: [],
      attachments: [],
    };
  }

  /**
   * Where a path starts, as a frame target: the target an approach goal takes
   * before a `trace` stage, and the place an aimed approach's time is read to
   * (`AutoMovieMotionHumanReach.measure`).
   *
   * The target is the first point in the path's frame, turned as the frame is.
   * A circle starting `near` starts at the point of its rim nearest the
   * performer as the action is entered.
   *
   * @param context The occurrence's context.
   * @param props The path and its frame.
   * @returns The first point's frame target.
   * @throws {AutoMovieMotionHumanRefusal} As {@link along} does for the path's
   *   points and a circle's radius.
   */
  export function start(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IStart,
  ): IAutoMovieMotionFrameTarget {
    const first: IAutoMovieVector3 = layout(context, props.path, props.frame)[0]!;
    return {
      type: "offset",
      of: props.frame,
      transform: { position: first, rotation: IDENTITY },
    };
  }

  /**
   * How many seconds a path takes, for sizing the phase {@link along} or a
   * `trace` stage runs over: its length over the tracing speed, and never less
   * than its time-optimal timing at the hand's rate limits, so a window this
   * long is never refused.
   *
   * The length is the sum of the path's straight segments, the circle's drawn
   * through its points. The speed is the law's own: a pen writing and a cloth
   * wiping differ by an order of magnitude, so no one default fits. The rate
   * limits are the defaults keys `trace.velocity` and `trace.acceleration`.
   *
   * @param context The occurrence's context.
   * @param props The path, its frame and the pace.
   * @returns Seconds.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `speed`) for a pace
   *   that is not positive: give the pace in metres per second. As
   *   {@link along} does for the path's points and a circle's radius.
   */
  export function length(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.ILength,
  ): number {
    if (!(props.speed > 0))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "speed",
        value: props.speed,
        reason: `a path is traced at a positive pace, and this one is ${props.speed} m/s`,
        fix: "give the pace in metres per second",
      });
    const points: IAutoMovieVector3[] = layout(context, props.path, props.frame);
    const timed: HumanTracePath.ITimed = HumanTracePath.time(
      points,
      limits(context, []),
    );
    return Math.max(HumanTracePath.length(points) / props.speed, timed.duration);
  }
}

/*
 * The hand's rate limits the path is timed under, for this occurrence, their
 * uses recorded.
 */
function limits(
  context: IAutoMovieMotionHumanActionContext,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): HumanKnotTiming.ILimit {
  return {
    velocity: defaulted(context, "trace.velocity", uses),
    acceleration: defaulted(context, "trace.acceleration", uses),
  };
}

/*
 * A numeric default's value for this occurrence, its use recorded.
 */
function defaulted(
  context: IAutoMovieMotionHumanActionContext,
  key: IAutoMovieMotionHumanDefault.Key,
  uses: IAutoMovieMotionHumanDefault.IUse[],
): number {
  const valued: IAutoMovieMotionHumanDefault.IValued =
    AutoMovieMotionHumanDefaults.value(context, { key });
  uses.push(valued.use);
  return typeof valued.value === "number" ? valued.value : 0;
}

/*
 * The hand's turn, elbow and surface offset held through the path, read once
 * on the posture so far at the window's opening, in the path's frame.
 */
interface IHeld {
  /*
   * The hand's rotation from rest, in the frame.
   */
  rotation: IAutoMovieQuaternion;

  /*
   * The elbow's point, in the frame: the bend hint carried with the frame.
   */
  elbow: IAutoMovieVector3;

  /*
   * The effector surface's point from the wrist, hand-local metres, as the
   * fingers are posed.
   */
  offset: IAutoMovieVector3;
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * The hand an effector names, or the refusal of any other effector.
 */
function handOf(
  effector: IAutoMovieMotionHumanEffector,
): IAutoMovieMotionHumanEffector.IHand {
  if (effector.type === "hand") return effector;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "effector",
    value: effector.type,
    reason: `a path is traced by a hand surface, not by the ${effector.type}`,
    fix: "trace with a hand surface, or move the body part with AutoMovieMotionHumanReach",
  });
}

/*
 * A path's points in its frame, its repeats and a circle's radius admitted.
 */
function layout(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.Path,
  frame: IAutoMovieMotionFrameTarget,
): IAutoMovieVector3[] {
  if (path.type === "polyline" && path.points.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path.points",
      value: path.points.length,
      reason: `a path needs at least two points, and this one has ${path.points.length}`,
      fix: "give the path its start and its end",
    });
  const radius: number =
    path.type === "circle"
      ? typeof path.radius === "number"
        ? path.radius
        : aperture(context, path.radius.site) / 2
      : 0;
  const start: number =
    path.type === "circle"
      ? path.start === undefined || path.start === "near"
        ? nearest(context, frame)
        : (path.start * Math.PI) / 180
      : 0;
  const points: IAutoMovieVector3[] = HumanTracePath.points(path, radius, start);
  const k: number = HumanTracePath.repeated(points);
  if (k >= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `path.points[${k}]`,
      value: k,
      reason: `point ${k} repeats the point before it, so the path does not move between them`,
      fix: "remove the repeated point, or give the circle a positive radius",
    });
  return points;
}

/*
 * A site's affordance aperture, metres.
 */
function aperture(
  context: IAutoMovieMotionHumanActionContext,
  site: IAutoMovieMotionFrameTarget.ISite,
): number {
  const found: IAutoMovieAffordance | undefined =
    site.entity === undefined
      ? undefined
      : context
          .prop(site.entity)
          .prop.affordances?.find((a: IAutoMovieAffordance): boolean => a.id === site.site);
  if (found?.aperture === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "path.radius.site",
      value: `${site.entity ?? context.subject}.${site.site}`,
      reason: "the circle's radius is read from the site's aperture, and the site states none",
      fix: "give the circle's radius in metres",
    });
  return found.aperture;
}

/*
 * The angle in the frame's XZ plane, radians from +X toward +Z, of the
 * performer's root as the action is entered: where a `near` circle starts.
 */
function nearest(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): number {
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target,
    seconds: 0,
  });
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(context.entry.posture.root, frame.position),
  );
  return Math.atan2(local.z, local.x);
}

/*
 * The hand held through the path, read on the posture so far at the window's
 * opening, and the reach of every point refused from there.
 */
function holdAt(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  points: readonly IAutoMovieVector3[],
  from: number,
  before: IAutoMovieMotionHumanPrimitive.Reader,
): IHeld {
  const posture: IAutoMovieMotionHumanPosture = before(from);
  const bones: ReturnType<typeof poseBones> = poseBones(
    context.body,
    resolveHumanPosture(context.body, posture),
  );
  const frame: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target,
    seconds: from,
    before: (s: number) => before(s),
  });
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  const wrist = bones.get(`${side}Hand`)!;
  const tip: IAutoMovieVector3 = HumanHand.frame(context.body, bones, side, surface).point;
  const shoulder: IAutoMovieVector3 = bones.get(`${side}UpperArm`)!.worldPosition;
  const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
    AutoMovieEngineVector3.subtract(tip, wrist.worldPosition),
  );
  const span: number =
    context.body.measure.upperArm +
    context.body.measure.forearm +
    AutoMovieEngineVector3.length(offset);
  points.forEach((point: IAutoMovieVector3, k: number): void => {
    const distance: number = AutoMovieEngineVector3.distance(
      shoulder,
      place(frame, point),
    );
    if (distance > span)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `path.points[${k}]`,
        value: distance,
        feasible: { kind: "range", minimum: 0, maximum: span, unit: "m" },
        reason: `point ${k} lies ${(distance * 1000).toFixed(0)} mm from the ${side} shoulder, beyond the arm's ${(span * 1000).toFixed(0)} mm`,
        fix: "move the path or the performer so every point is within the arm's reach",
      });
  });
  return {
    rotation: AutoMovieEngineQuaternion.multiply(inverse, wrist.worldRotation),
    elbow: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        bones.get(`${side}LowerArm`)!.worldPosition,
        frame.position,
      ),
    ),
    offset,
  };
}

/*
 * A point of a frame, world metres.
 */
function place(
  frame: IAutoMovieRigidTransform,
  local: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(frame.rotation, local),
  );
}

/*
 * The hand's contact window on a site frame's entity over the window, no
 * load: a path lies on a surface without bearing the body.
 */
function contacts(
  frame: IAutoMovieMotionFrameTarget,
  side: AutoMovieHumanSide,
  from: number,
  to: number,
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  if (frame.type !== "site" || frame.entity === undefined) return [];
  return [
    {
      kind: "bear",
      part: `${side}Hand`,
      load: 0,
      support: { kind: "prop", subject: frame.entity },
      from: from / duration,
      to: to / duration,
    },
  ];
}

