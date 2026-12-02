import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../compose/prepared/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../compose/prepared/prepareHumanLimbTrack";
import { prepareHumanPart } from "../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../posture/internal/HumanHand";
import { preparePoseBones } from "../posture/internal/preparePoseBones";
import { prepareHumanAdaptiveKnots } from "../posture/internal/prepareHumanAdaptiveKnots";
import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";
import { prepareHumanFrame } from "./internal/prepareHumanFrame";
import type { IHumanTracePathTimed } from "../compose/internal/IHumanTracePathTimed";
import { humanTracePathLayout } from "../compose/internal/humanTracePathLayout";
import { humanTracePathLength } from "../compose/internal/humanTracePathLength";
import { humanTracePathTime } from "../compose/internal/humanTracePathTime";
import type { IHumanTraceTimed } from "../compose/internal/IHumanTraceTimed";
import type { IHumanTraceSize } from "../compose/internal/IHumanTraceSize";
import { prepareHumanTraceContacts } from "../compose/internal/humanTraceContacts";
import { prepareHumanTraceDefaulted } from "../compose/internal/humanTraceDefaulted";
import { humanTraceExtremes } from "../compose/internal/humanTraceExtremes";
import { humanTraceLimits } from "../compose/internal/humanTraceLimits";
import { humanTracePlace } from "../compose/internal/humanTracePlace";
import {
  type IHumanTraceSurface,
  prepareHumanTraceSurfaces,
} from "../compose/internal/humanTraceSurfaces";
import { prepareHumanTraceTimed } from "../compose/internal/humanTraceTimed";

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
   * A hand surface, or a point of a held prop, moved along a path over a
   * window, the hand held at the turn it had when the window opened.
   *
   * Use it for writing, wiping, a bow on a string, a brush, a baton or a
   * fingertip swiped along a screen (`indexPad` with a slab `contact`). Use
   * `AutoMovieMotionHumanRepeat` for a repeated stroke.
   *
   * Inputs: `effector` is the hand surface that follows the path (the palm
   * when the surface is absent), or a held prop's site, which the hand follows
   * rigidly; `ratios` times a polyline's points instead of the hand's limits;
   * `elbow` bends the arm along it; `path` is points in `frame`, metres, or a
   * circle in the frame's XZ plane; `frame` is read at every second; `contact`
   * marks the path as lying on the frame's entity, so the part opens a contact
   * window on it; `start` and `end` are the phases' instants the path starts and
   * ends at. A pen-up segment is written as points off the surface (positive
   * Y in the frame).
   *
   * Result: one limb track on the hand's arm (`leftArm` or `rightArm`) from
   * `start` to `end`, held in the frame read live as the input
   * `trace.<side>`, keyed at rest at both ends and at every pen transition and
   * passing through the knots placed between them where the keyed curve would
   * stray more than a film refinement from the path (AutoKnots, Vitenti et al.
   * 2024); the hand keeps the turn and the elbow the place they have in the
   * frame as the body is entered, and the arm is fitted once at each key there.
   * When `contact` is given, a `bear` contact window of no load on a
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
   *   effector that is neither a hand surface nor a held prop's point: for a
   *   foot or another body part, use `AutoMovieMotionHumanReach`. `parameter`
   *   (axis `ratios`) for ratios that do not match the points or increase. `parameter` (axis `end`)
   *   when `end` is not after `start`, or when the window is shorter than the
   *   path's time-optimal timing, with `feasible` the shortest window: lengthen
   *   the phase, or shorten the path. `parameter` (axis `path.points[i]`) for a
   *   point that repeats the one before it, or a polyline of fewer than two
   *   points: remove the repeat. `affordance` (axis `path.radius.site`) for a
   *   circle whose site states no aperture: give the radius in metres. `reach`
   *   (axis `path.points[i]`) for the first point the arm cannot reach from
   *   where the shoulder is as the body is entered, at the smallest or the
   *   largest size the draw can give, with `feasible` the reachable distance:
   *   move the frame or the performer nearer. A far point within about 28 %
   *   (novice) or 14 % (elite) of the path's extent of the arm's limit is
   *   refused this way although the nominal path would reach it.
   *   A key the arm cannot take refuses with the limb fit's kind, its axis
   *   under `keys[i]`.
   * @todo A held prop's point, `ratios` and `elbow` throw.
   */
  export function along<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanTrace.IAlong<Instant>,
  ): IAutoMovieMotionHumanPreparedPart {
    if (
      props.effector.type === "held" ||
      props.ratios !== undefined ||
      props.elbow !== undefined
    )
      return pendingAuthoringMember(
        "AutoMovieMotionHumanTrace.along (held, shares, elbow)",
        [context, props],
      );
    const hand: IAutoMovieMotionHumanEffectorHand = handOf(props.effector);
    const side: AutoMovieHumanSide = hand.side;
    const surface: IAutoMovieMotionHumanHand.Surface = hand.surface ?? "palm";
    const begins: number = props.phases.time(props.start);
    const ends: number = props.phases.time(props.end);
    const traced: IHumanTraceTimed = prepareHumanTraceTimed(context, {
      path: props.path,
      frame: props.frame,
      start: begins,
      end: ends,
      axis: "end",
      label: String(props.end),
    });
    const size: IHumanTraceSize = traced.size;
    const frame: (t: number) => IAutoMovieRigidTransform = prepareHumanFrame(
      context,
      props.frame,
    )().at;
    const held: IHeld = holdAt(
      context,
      frame(begins),
      side,
      surface,
      humanTraceExtremes(traced),
      traced.points.length,
    );
    const spans: IHumanTraceSurface[] = prepareHumanTraceSurfaces(traced)(
      begins,
      ends,
    );
    // The path is at rest at both ends and at every pen transition, so those
    // are stop keys; the knots placed between them where the key curve would
    // stray from the path (AutoKnots) are passed through.
    const rests: readonly number[] = [
      begins,
      ends,
      ...spans.flatMap(({ start, end }: IHumanTraceSurface): number[] => [
        start,
        end,
      ]),
    ];
    const ordered: readonly number[] = [...rests].sort(
      (a: number, b: number): number => a - b,
    );
    const times: readonly number[] = prepareHumanAdaptiveKnots({
      start: begins,
      end: ends,
      evaluate: (t: number): readonly number[] => {
        const point: IAutoMovieVector3 = traced.local(t);
        return [point.x, point.y, point.z];
      },
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT,
      },
      requiredTimes: rests,
    }).times;
    // The surface's point from the wrist, in the frame, as the hand is held.
    const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      held.rotation,
      held.offset,
    );
    const input: string = side === "left" ? "trace.left" : "trace.right";
    // Whether the path rests at a key's second: the first rest at or after it
    // is that second.
    const firstAtOrAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        ordered.length,
        (index: number): number => ordered[index]!,
      );
    function rested(time: number): boolean {
      return ordered[firstAtOrAfter(time)] === time;
    }
    return prepareHumanPart({
      tracks: [
        prepareHumanLimbTrack({
          start: begins,
          end: ends,
          body: context.body,
          limb: side === "left" ? "leftArm" : "rightArm",
          input,
          keys: times.map(
            (time: number): IHumanLimbKey => ({
              type: rested(time) ? "stop" : "pass",
              time,
              goal: {
                point: AutoMovieEngineVector3.subtract(
                  traced.local(time),
                  lever,
                ),
                rotation: held.rotation,
                bend: held.elbow,
              },
              pose: context.entry.pose,
              frame: frame(time),
            }),
          ),
          command: "AutoMovieMotionHumanTrace.along",
          ...(context.work === undefined ? {} : { work: context.work }),
        }),
      ],
      inputs: [{ name: input, target: props.frame }],
      contacts:
        props.contact === undefined
          ? []
          : prepareHumanTraceContacts(
              props.frame,
              side === "left" ? "leftHand" : "rightHand",
            )(spans, props.phases.end),
      defaults: traced.uses,
      variations: size.use === undefined ? [] : [size.use],
    });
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
    const first: IAutoMovieVector3 = humanTracePathLayout(
      context,
      props.path,
      props.frame,
    )[0]!;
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
    const points: IAutoMovieVector3[] = humanTracePathLayout(
      context,
      props.path,
      props.frame,
    );
    const timed: IHumanTracePathTimed = humanTracePathTime(
      points,
      humanTraceLimits(context).limit,
      prepareHumanTraceDefaulted(context)("contact.touch").value,
    );
    return Math.max(humanTracePathLength(points) / props.speed, timed.duration);
  }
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
): IAutoMovieMotionHumanEffectorHand {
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
 * The hand held through the path, read on the body as it is entered and in
 * the path's frame at the window's opening, and the reach of every point
 * refused from there. The points are
 * the path at each extreme size, `count` per size, so point `k` is the path's
 * point `k % count`.
 */
function holdAt(
  context: IAutoMovieMotionHumanActionContext,
  frame: IAutoMovieRigidTransform,
  side: AutoMovieHumanSide,
  surface: IAutoMovieMotionHumanHand.Surface,
  points: readonly IAutoMovieVector3[],
  count: number,
): IHeld {
  const left: boolean = side === "left";
  const bones: IAutoMovieResolvedBones = preparePoseBones(context.body)(
    context.entry.pose,
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  const wrist: IAutoMovieResolvedBone =
    bones[
      left
        ? AutoMovieEngineBoneIndex.leftHand
        : AutoMovieEngineBoneIndex.rightHand
    ]!;
  const tip: IAutoMovieVector3 = HumanHand.prepareFrame(
    context.body,
    side,
    surface,
  )(bones).point;
  const shoulder: IAutoMovieVector3 =
    bones[
      left
        ? AutoMovieEngineBoneIndex.leftUpperArm
        : AutoMovieEngineBoneIndex.rightUpperArm
    ]!.worldPosition;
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
      humanTracePlace(frame, point),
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
        bones[
          left
            ? AutoMovieEngineBoneIndex.leftLowerArm
            : AutoMovieEngineBoneIndex.rightLowerArm
        ]!.worldPosition,
        frame.position,
      ),
    ),
    offset,
  };
}

