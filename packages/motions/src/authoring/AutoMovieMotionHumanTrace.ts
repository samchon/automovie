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
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmTarget } from "../compose/internal/AutoMovieMotionHumanArmTarget";
import { AutoMovieMotionHumanVariationDraw } from "../compose/internal/AutoMovieMotionHumanVariationDraw";
import { HumanTracePath } from "../compose/internal/HumanTracePath";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import type { HumanKnotTiming } from "../posture/internal/HumanKnotTiming";
import { poseBones } from "../posture/internal/poseBones";
import { resolveHumanPosture } from "../posture/internal/resolveHumanPosture";
import { HumanSkill } from "../skill/internal/HumanSkill";
import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "./AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "./AutoMovieMotionHumanVariation";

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
 * and at every pen transition, so a pen-down stretch stays on its surface
 * (Flash and Hogan 1985, J Neurosci 5:1688), timed by time-optimal path
 * parameterisation under the hand's rate limits (TOPP-RA, Pham and Pham 2018,
 * IEEE T-RO 34:645; the defaults keys `trace.velocity` and
 * `trace.acceleration`) and stretched uniformly to fill the window (Hollerbach
 * 1984). A path in a moving frame (a partner's arm, a moving prop) is read at
 * every second, so the hand follows the frame.
 *
 * Variation: one size per pass. `along` scales the path in the frame's XZ
 * plane by a draw of {@link AMPLITUDE} (nominal 1, a scatter that falls with
 * skill), a polyline about its first point and a circle about its centre, so
 * points on the surface stay on it and two passes of one performer differ in
 * size. A circle whose radius is a site's aperture keeps the site's size. Its
 * timing varies with its window, a phase length, and its points with the
 * places the law draws them from. A closed path traced over and over is
 * `AutoMovieMotionHumanRepeat.of` with a `trace` stroke, which varies each
 * cycle.
 */
export namespace AutoMovieMotionHumanTrace {
  /**
   * How much a traced path's size differs from pass to pass and from person to
   * person: the scale {@link along} draws for one pass through
   * `AutoMovieMotionHumanVariation.quantity`, nominal 1 at every skill, with a
   * coefficient of variation of 10 % for a novice and 5 % for an elite on the
   * `path` axis.
   */
  export const AMPLITUDE: IAutoMovieMotionHumanVariation.IRange = {
    key: "trace.amplitude",
    novice: 1,
    elite: 1,
    unit: "",
    source: {
      type: "provisional",
      missing:
        "the pass-to-pass coefficient of variation of a traced path's size for novice and skilled adults (about 5 % for skilled adult handwriting, attributed to van Galen 1991; the novice's 10 % is unmeasured)",
    },
    axis: "path",
    scatter: [0.1, 0.05],
  };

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
   * second; when `contact` is given, a `bear` contact window of no load on a
   * site frame's entity over each stretch the path lies on the surface (its
   * height within `contact.touch`), none while the pen is up; the defaults
   * `trace.velocity`, `trace.acceleration` and `contact.touch` reported, and
   * the pass's size (`trace.amplitude`) in `variations`. The fingers are left
   * to `AutoMovieMotionHumanHand.shape`.
   *
   * Variation: the pass's size is drawn from {@link AMPLITUDE} and scales the
   * path in the frame's XZ plane, a polyline about its first point and a
   * circle about its centre; a circle sized by a site's aperture keeps it. The
   * spread is shrunk until the largest drawn size still fits the window at the
   * hand's rate limits, and the reach is judged at the smallest and the largest
   * size the draw can give, so no refusal depends on the seed.
   *
   * Source: the minimum-jerk path (Flash and Hogan 1985), timed time-optimally
   * (TOPP-RA, Pham and Pham 2018) and stretched uniformly over the window
   * (Hollerbach 1984); the size's scatter is provisional (`AMPLITUDE`).
   *
   * @param context The occurrence's context.
   * @param props The phases, the effector, the path, its frame, the contact
   *   and the window.
   * @returns The part.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `effector`) for an
   *   effector that is not a hand surface: for a held prop's point, trace the
   *   holding hand's surface; for a foot or another body part, use
   *   `AutoMovieMotionHumanReach`. `parameter` (axis `to`)
   *   when `to` is not after `from`, or when the window is shorter than the
   *   path's time-optimal timing, with `feasible` the shortest window: lengthen
   *   the phase, or shorten the path. `parameter` (axis `path.points[i]`) for a
   *   point that repeats the one before it, or a polyline of fewer than two
   *   points: remove the repeat. `affordance` (axis `path.radius.site`) for a
   *   circle whose site states no aperture: give the radius in metres. `reach`
   *   (axis `path.points[i]`) for the first point the arm cannot reach from
   *   where the shoulder is when the window opens, at the smallest or the
   *   largest size the draw can give, with `feasible` the reachable distance:
   *   move the frame or the performer nearer. A far point within about 28 %
   *   (novice) or 14 % (elite) of the path's extent of the arm's limit is
   *   refused this way although the nominal path would reach it.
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
    const pivot: IAutoMovieVector3 =
      props.path.type === "polyline" ? points[0]! : { x: 0, y: 0, z: 0 };
    const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
    const timed: HumanTracePath.ITimed = HumanTracePath.time(
      points,
      limits(context, uses),
      defaulted(context, "contact.touch", uses),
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
    const stretch: number = timed.duration / (to - from);
    const size: ISize = sized(
      context,
      props.path,
      (to - from) / timed.duration,
    );
    function local(seconds: number): IAutoMovieVector3 {
      return scaled(
        timed.at((Math.min(to, Math.max(from, seconds)) - from) * stretch),
        pivot,
        size.scale,
      );
    }
    const limb: "leftArm" | "rightArm" = `${side}Arm`;
    let held: IHeld | undefined;
    function hold(before: IAutoMovieMotionHumanPrimitive.Reader): IHeld {
      if (held !== undefined) return held;
      held = holdAt(
        context,
        props.frame,
        side,
        surface,
        size.extremes.flatMap((s: number): IAutoMovieVector3[] =>
          points.map((p: IAutoMovieVector3): IAutoMovieVector3 =>
            scaled(p, pivot, s),
          ),
        ),
        points.length,
        from,
        before,
      );
      return held;
    }
    const primitive: IAutoMovieMotionHumanPrimitive = {
      channels: [limb],
      from,
      to,
      ...(props.contact === undefined
        ? {}
        : {
            contacts: contacts(
              props.frame,
              side,
              timed.surfaces.map(
                (span: HumanTracePath.ISpan): readonly [number, number] => [
                  span.from === 0
                    ? from
                    : from + (to - from) * (span.from / timed.duration),
                  span.to === timed.duration
                    ? to
                    : from + (to - from) * (span.to / timed.duration),
                ],
              ),
              props.phases.duration,
            ),
          }),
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
      ...(size.use === undefined ? {} : { variations: [size.use] }),
    };
  }

  /**
   * Where a path starts, as a frame target: the target an approach goal takes
   * before a `trace` stage, and the place an aimed approach's time is read to
   * (`AutoMovieMotionHumanReach.measure`).
   *
   * Use it to bring the hand onto a path before {@link along} or a `trace`
   * stage: give it as the goal of the stage that precedes the path. For a
   * repeated stroke, use `AutoMovieMotionHumanRepeat.start`.
   *
   * The target is the first point in the path's frame, turned as the frame is.
   * A circle starting `near` starts at the point of its rim nearest the
   * performer as the action is entered.
   *
   * Variation: none. The start is the path's own first point; a pass's drawn
   * size scales a polyline about that point and a circle about its centre, so
   * a polyline starts there at every size.
   *
   * Source: the path's geometry.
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
   * Use it to size the phase a path runs over before laying the phases out,
   * so the window is long enough for the path at the law's pace. For a
   * repeated stroke, use `AutoMovieMotionHumanRepeat.length`.
   *
   * The length is the sum of the path's straight segments, the circle's drawn
   * through its points. The speed is the law's own: a pen writing and a cloth
   * wiping differ by an order of magnitude, so no one default fits; a law
   * whose pace differs with skill reads it through
   * `AutoMovieMotionHumanVariation.quantity` from its discipline's range. The
   * rate limits are the defaults keys `trace.velocity` and
   * `trace.acceleration`.
   *
   * Variation: none of its own; the pace's is the law's. The length is read at
   * the path's nominal size: a pass drawn larger fits the window as
   * {@link along} shrinks its spread to.
   *
   * Source: the time-optimal timing (TOPP-RA, Pham and Pham 2018) of the
   * minimum-jerk path (Flash and Hogan 1985), stretched uniformly over a longer
   * window (Hollerbach 1984).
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
      defaulted(context, "contact.touch", []),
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
    fix:
      effector.type === "held"
        ? "trace the holding hand's surface"
        : "move the body part with AutoMovieMotionHumanReach",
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
 * One pass's size: the scale the path is drawn at, the smallest and the
 * largest scale its draw can give, where the reach is judged, and its report
 * entry; scale 1 and no entry for a circle sized by a site.
 */
interface ISize {
  scale: number;
  extremes: readonly number[];
  use?: IAutoMovieMotionHumanVariation.IUse;
}

/*
 * The pass's size: a draw of `AMPLITUDE`, its spread shrunk until the largest
 * scale the truncated draw can give fits the window. A path scaled by `s`
 * keeps the window's stretched timing within the rate limits while
 * `s <= room`, since each coordinate's rate scales by `s` and its acceleration
 * by `s` over the square of the stretch.
 */
function sized(
  context: IAutoMovieMotionHumanActionContext,
  path: IAutoMovieMotionHumanTrace.Path,
  room: number,
): ISize {
  if (path.type === "circle" && typeof path.radius !== "number")
    return { scale: 1, extremes: [1] };
  const range: IAutoMovieMotionHumanVariation.IRange =
    AutoMovieMotionHumanTrace.AMPLITUDE;
  const [novice, elite] = range.scatter ?? [0, 0];
  const share: number = range.style ?? AutoMovieMotionHumanVariation.STYLE;
  const envelope: number =
    HumanSkill.quantity(context.skill, range.axis ?? "path", novice, elite) *
    AutoMovieMotionHumanVariationDraw.TRUNCATE *
    (Math.sqrt(share) + Math.sqrt(1 - share));
  const fit: number =
    envelope === 0 ? 0 : Math.min(1, (room - 1) / envelope);
  const drawn: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range });
  const scale: number = 1 + fit * (drawn.value - 1);
  return {
    scale,
    extremes: [1 - fit * envelope, 1 + fit * envelope],
    use: { ...drawn.use, value: scale },
  };
}

/*
 * A path point scaled in the frame's XZ plane about a pivot, its height kept.
 */
function scaled(
  point: IAutoMovieVector3,
  pivot: IAutoMovieVector3,
  scale: number,
): IAutoMovieVector3 {
  return {
    x: pivot.x + scale * (point.x - pivot.x),
    y: point.y,
    z: pivot.z + scale * (point.z - pivot.z),
  };
}

/*
 * The hand held through the path, read on the posture so far at the window's
 * opening, and the reach of every point refused from there. The points are
 * the path at each extreme size, `count` per size, so point `k` is the path's
 * point `k % count`.
 */
function holdAt(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  points: readonly IAutoMovieVector3[],
  count: number,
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
  points.forEach((point: IAutoMovieVector3, index: number): void => {
    const k: number = index % count;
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
        reason: `point ${k} lies up to ${(distance * 1000).toFixed(0)} mm from the ${side} shoulder over the sizes a pass may be drawn at, beyond the arm's ${(span * 1000).toFixed(0)} mm`,
        fix: "move the path or the performer nearer, so every point is within the arm's reach at the path's smallest and largest drawn size",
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
 * The hand's contact windows on a site frame's entity, one over each stretch
 * the path lies on the surface (action seconds), no load: a path lies on a
 * surface without bearing the body. A stretch of no length opens none.
 */
function contacts(
  frame: IAutoMovieMotionFrameTarget,
  side: AutoMovieHumanSide,
  spans: readonly (readonly [number, number])[],
  duration: number,
): IAutoMovieMotionHumanContactWindow[] {
  if (frame.type !== "site" || frame.entity === undefined) return [];
  const subject: string = frame.entity;
  return spans
    .filter(([from, to]: readonly [number, number]): boolean => to > from)
    .map(
      ([from, to]: readonly [number, number]): IAutoMovieMotionHumanContactWindow => ({
        kind: "bear",
        part: `${side}Hand`,
        load: 0,
        support: { kind: "prop", subject },
        from: from / duration,
        to: to / duration,
      }),
    );
}

