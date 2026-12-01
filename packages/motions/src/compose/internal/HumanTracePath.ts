import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanTrace,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanKnotTiming } from "../../posture/internal/HumanKnotTiming";
import { prepareHumanKnotTrajectory } from "../../posture/internal/prepareHumanKnotTrajectory";

/*
 * The private solver behind `AutoMovieMotionHumanTrace`: a path's via points
 * in its frame, and the path timed through them.
 *
 * The geometric path is the minimum-jerk path through the via points (Flash
 * and Hogan 1985, J Neurosci 5:1688; `HumanMinimumJerkSpline`), at rest at
 * both ends and at every pen transition, and its timing the time-optimal one
 * under a box on each
 * coordinate's rate and acceleration (TOPP-RA, Pham and Pham 2018, IEEE T-RO
 * 34:645; `HumanKnotTiming`). A window longer than the time-optimal timing is
 * filled by scaling the time uniformly, which keeps the path's shape and
 * slows every rate in proportion (Hollerbach 1984, ASME J Dyn Syst Meas
 * Control 106:102), so the path stays within its limits.
 */
export namespace HumanTracePath {
  /*
   * How many via points a circle is drawn through, its start repeated at its
   * end: 24 points place each within 1.2 % of the radius of the arc between
   * its neighbours (sagitta `r (1 - cos(pi / 24))`), below a millimetre for
   * any hand-sized circle.
   */
  export const CIRCLE: number = 24;

  /*
   * The greatest chord error of a timing grid interval, metres: a tenth of a
   * millimetre, below the contact tolerance (`contact.point`).
   */
  export const PRECISION: number = 1e-4;

  /*
   * The greatest share by which a rate or acceleration may pass its limit
   * between TOPP-RA's gridpoints.
   */
  export const OVERSHOOT: number = 0.02;

  /*
   * A path's via points in its frame for an action, metres: a circle's radius
   * read from its site's aperture when it names one, and a `near` circle
   * started at the rim point nearest the performer as the action is entered.
   * Every reader of a path (`AutoMovieMotionHumanTrace`, a repeated trace
   * stroke) lays it out here, so they agree on it.
   * Parameter context: The occurrence's context.
   * Parameter path: The path.
   * Parameter frame: Its frame.
   * Returns: The points, consecutive points distinct.
   * Refuses with `parameter` (axis `path.points`) for a polyline of fewer
   * than two points, (axis `path.points[k]`) for a point repeating the one
   * before it, (axis `path.turns`) for a circle's turns that are not a whole
   * number from 1, and `affordance` (axis `path.radius.site`) for a circle
   * whose site states no aperture.
   */
  export function layout(
    context: IAutoMovieMotionHumanActionContext,
    path: IAutoMovieMotionHumanTrace.IPath,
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
    if (
      path.type === "circle" &&
      path.turns !== undefined &&
      !(Number.isInteger(path.turns) && path.turns >= 1)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "path.turns",
        value: path.turns,
        reason: `a circle is gone round a whole number of times, at least once, not ${path.turns}`,
        fix: "give the turns as a whole number from 1",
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
    const laid: IAutoMovieVector3[] = points(path, radius, start);
    const k: number = repeated(laid);
    if (k >= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `path.points[${k}]`,
        value: k,
        reason: `point ${k} repeats the point before it, so the path does not move between them`,
        fix: "remove the repeated point, or give the circle a positive radius",
      });
    return laid;
  }

  /*
   * A path's via points in its frame, metres.
   * Parameter path: The path.
   * Parameter radius: A circle's radius, metres, resolved by the caller.
   * Parameter start: A circle's starting angle, radians from the frame's +X
   * toward +Z.
   * Returns: The points, consecutive points distinct.
   */
  export function points(
    path: IAutoMovieMotionHumanTrace.IPath,
    radius: number,
    start: number,
  ): IAutoMovieVector3[] {
    if (path.type === "polyline") return path.points.map((p) => ({ ...p }));
    const out: IAutoMovieVector3[] = [];
    const turns: number = path.turns ?? 1;
    for (let k: number = 0; k <= CIRCLE * turns; ++k) {
      const angle: number = start + (2 * Math.PI * k) / CIRCLE;
      out.push({
        x: radius * Math.cos(angle),
        y: 0,
        z: radius * Math.sin(angle),
      });
    }
    return out;
  }

  /*
   * The index of the first point that repeats the one before it, or -1.
   * Parameter points: The via points.
   * Returns: The index.
   */
  export function repeated(points: readonly IAutoMovieVector3[]): number {
    for (let k: number = 1; k < points.length; ++k) {
      const a: IAutoMovieVector3 = points[k - 1]!;
      const b: IAutoMovieVector3 = points[k]!;
      if (Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) === 0) return k;
    }
    return -1;
  }

  /*
   * The path's length along its straight segments, metres.
   * Parameter points: The via points.
   * Returns: The summed chord length.
   */
  export function length(points: readonly IAutoMovieVector3[]): number {
    let sum: number = 0;
    for (let k: number = 1; k < points.length; ++k) {
      const a: IAutoMovieVector3 = points[k - 1]!;
      const b: IAutoMovieVector3 = points[k]!;
      sum += Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    return sum;
  }

  /*
   * A path timed through its via points.
   */
  export interface ITimed {
    /*
     * The time-optimal duration under the limits, seconds.
     */
    duration: number;

    /*
     * The stretches of the timing that lie on the surface, in order, seconds
     * of the time-optimal timing: each piece whose via points all lie on it.
     */
    surfaces: readonly ISpan[];

    /*
     * The point at a second of the time-optimal timing, metres in the frame;
     * the first point before 0 and the last after `duration`.
     */
    at(seconds: number): IAutoMovieVector3;
  }

  /*
   * A stretch of a timing, seconds.
   */
  export interface ISpan {
    from: number;
    to: number;
  }

  /*
   * Time a path through its via points under one limit box, rest to rest, and
   * at rest at every pen transition.
   *
   * A via point lies on the surface when its height is within `touch` of the
   * frame's XZ plane. Each surface point next to a point off the surface is a
   * rest, so the path splits there into rest-to-rest pieces: a pen-down
   * stretch is its own piece through points of no height, and its minimum-jerk
   * curve then has no height anywhere, where one curve through the whole path
   * would bend off the surface, or through it, next to a lift. A path with no
   * lift is one piece.
   * Parameter points: The via points, two or more, consecutive points
   * distinct.
   * Parameter limit: The greatest rate and acceleration of each coordinate.
   * Parameter touch: The height within which a point lies on the surface,
   * metres.
   * Returns: The timed path, shared with every earlier call of the same
   * points, limits and touch: the timing is pure, and a law sizes its phase
   * by `length` before `along` times the same path again.
   */
  export function time(
    points: readonly IAutoMovieVector3[],
    limit: HumanKnotTiming.ILimit,
    touch: number,
  ): ITimed {
    const key: string = JSON.stringify([points, limit.velocity, limit.acceleration, touch]);
    const known: ITimed | undefined = TIMED.get(key);
    if (known !== undefined) {
      // Most recently used last, so the oldest entry is the one evicted.
      TIMED.delete(key);
      TIMED.set(key, known);
      return known;
    }
    const timed: ITimed = timeOnce(points, limit, touch);
    TIMED.set(key, timed);
    if (TIMED.size > TIMED_CAPACITY)
      TIMED.delete(TIMED.keys().next().value!);
    return timed;
  }
}

/* The timings already computed, least recently used first. */
const TIMED: Map<string, HumanTracePath.ITimed> = new Map();

/* How many timings are kept: a production's distinct traced paths. */
const TIMED_CAPACITY: number = 256;

/* `HumanTracePath.time` without its memo. */
function timeOnce(
  points: readonly IAutoMovieVector3[],
  limit: HumanKnotTiming.ILimit,
  touch: number,
): HumanTracePath.ITimed {
  const on = (p: IAutoMovieVector3): boolean => Math.abs(p.y) <= touch;
  const cuts: number[] = [0];
  for (let k: number = 1; k + 1 < points.length; ++k)
    if (on(points[k]!) && (!on(points[k - 1]!) || !on(points[k + 1]!)))
      cuts.push(k);
  cuts.push(points.length - 1);
  const pieces: IPiece[] = [];
  let clock: number = 0;
  for (let i: number = 0; i + 1 < cuts.length; ++i) {
    const knots: readonly IAutoMovieVector3[] = points.slice(
      cuts[i]!,
      cuts[i + 1]! + 1,
    );
    const trajectory: prepareHumanKnotTrajectory.ITrajectory = prepareHumanKnotTrajectory(
      knots.map((p) => ({ position: [p.x, p.y, p.z], dwell: 0 })),
      {
        kind: "optimal",
        segments: knots.slice(1).map((): HumanKnotTiming.ILimit => limit),
        precision: HumanTracePath.PRECISION,
        overshoot: HumanTracePath.OVERSHOOT,
      },
    );
    const duration: number = trajectory.end - trajectory.start;
    pieces.push({ from: clock, to: clock + duration, trajectory, surface: knots.every(on) });
    clock += duration;
  }
  return {
    duration: clock,
    surfaces: pieces
      .filter((piece: IPiece): boolean => piece.surface)
      .map((piece: IPiece): HumanTracePath.ISpan => ({ from: piece.from, to: piece.to })),
    at: (seconds: number): IAutoMovieVector3 => {
      let piece: IPiece = pieces[0]!;
      for (const next of pieces) if (next.from <= seconds) piece = next;
      const p: number[] = piece.trajectory.position(
        piece.trajectory.start + seconds - piece.from,
      );
      return { x: p[0]!, y: p[1]!, z: p[2]! };
    },
  };
}

/*
 * A site's affordance aperture, metres.
 */
function aperture(
  context: IAutoMovieMotionHumanActionContext,
  site: IAutoMovieMotionFrameTargetSite,
): number {
  const found: IAutoMovieAffordance | undefined =
    site.entity === undefined
      ? undefined
      : context
          .prop(site.entity)
          .prop.affordances?.find(
            (a: IAutoMovieAffordance): boolean => a.id === site.site,
          );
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
  const frame: IAutoMovieRigidTransform =
    target.type === "world"
      ? target.transform
      : AutoMovieMotionHumanFrame.at(context, { target, seconds: 0 });
  const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.rotation),
    AutoMovieEngineVector3.subtract(context.entry.posture.root, frame.position),
  );
  return Math.atan2(local.z, local.x);
}

/*
 * One rest-to-rest piece of a timed path: its stretch of the timing, its
 * curve, and whether its via points all lie on the surface.
 */
interface IPiece {
  from: number;
  to: number;
  trajectory: prepareHumanKnotTrajectory.ITrajectory;
  surface: boolean;
}
