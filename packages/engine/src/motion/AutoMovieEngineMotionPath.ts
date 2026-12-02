import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineEnvelope } from "./AutoMovieEngineEnvelope";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import type { IPathBake, IPathLeaf, IPreparedCubic } from "./internal/bakeMotionPath";
import { bakeMotionPath, carry, prepareCubic } from "./internal/bakeMotionPath";
import type { IPathCubic } from "./internal/catmullRomSegment";
import { catmullRomSegment, straightSegment } from "./internal/catmullRomSegment";
import { refuseKernel } from "./internal/refuseKernel";

/**
 * A curve in space read by arc length, such as a rail, a lane, a flight line
 * or the line a snake follows.
 *
 * Use it when a place is a distance along a curve. Take a distance that changes
 * with time from `AutoMovieEngineMotionTrajectoryPlanner` or
 * `AutoMovieEngineMotionProfile`, and read this path there.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionPath {
  /** The points a path passes through and how it joins them. */
  export interface IProps {
    /** At least two points, metres; consecutive points differ. */
    points: readonly IAutoMovieVector3[];

    /**
     * `smooth` passes through every point with a continuous tangent, and
     * `straight` joins the points by segments; `smooth` when absent.
     */
    join?: "smooth" | "straight";

    /** Whether the last point joins the first; false when absent. */
    closed?: boolean;

    /**
     * The direction the frame's +Y leans toward at the start, any nonzero
     * length; world +Y when absent.
     */
    up?: IAutoMovieVector3;

    /**
     * The turn added about the tangent at each point, degrees, one per point,
     * such as a track's cant; 0 everywhere when absent.
     */
    tilt?: readonly number[];
  }

  /** A path at one distance along it. */
  export interface ISample {
    /** The distance, metres, wrapped into the path when it is closed. */
    distance: number;

    /** The point, metres. */
    point: IAutoMovieVector3;

    /** The unit direction of travel. */
    tangent: IAutoMovieVector3;

    /**
     * The frame: +Z along the tangent, +Y carried without twist from the start
     * and then turned by the tilt.
     */
    rotation: IAutoMovieQuaternion;

    /**
     * The curvature vector, one over metres, square to the tangent and toward
     * the bend's centre.
     */
    curvature: IAutoMovieVector3;
  }

  /** The nearest place on a path to a point. */
  export interface INearest extends ISample {
    /** The distance from the point to the path, metres, not negative. */
    gap: number;
  }

  /** A path prepared once. */
  export interface IPrepared {
    /** The path's length, metres, positive. */
    length: number;

    /** Whether the path closes on itself. */
    closed: boolean;

    /**
     * The path at a distance from its start.
     *
     * @param distance Metres. An open path runs on straight past its ends, and
     *   a closed one wraps.
     * @returns A fresh sample.
     */
    at: (distance: number) => ISample;

    /**
     * The place on the path nearest a point.
     *
     * @param point The point, metres.
     * @returns The nearest place; of several, the one first along the path.
     */
    nearest: (point: IAutoMovieVector3) => INearest;
  }

  /** Why a path is refused. */
  export type RefusalKind = "points" | "coincident" | "tilt" | "up";

  /**
   * Prepares a path through points, measured by arc length.
   *
   * Every distance lies within `AutoMovieEngineFilmTolerance`'s position
   * refinement of the curve's own. A read costs one binary search and one cubic,
   * and `nearest` the roots of one quintic per segment near the point. Between
   * two points the tilt changes linearly.
   *
   * A smooth path is the centripetal Catmull-Rom curve of three.js
   * `CatmullRomCurve3` (r160, `src/extras/curves/CatmullRomCurve3.js`, MIT). Its
   * lengths and frames follow Godot's `Curve3D` baking and
   * `sample_baked_with_rotation` (Godot 7c97c29, `scene/resources/curve.cpp`,
   * MIT). A closed path's frame returns to its start, its leftover twist spread
   * evenly along the length.
   *
   * @param props The points, their join, closing, up direction and tilts.
   * @returns The path, or a refusal: `points` for fewer than two, or fewer than
   *   three when closed (give more); `coincident` for equal consecutive points
   *   (drop one); `tilt` for tilts not one per point (give one each); `up` for
   *   an up along the first tangent (give one across it).
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    const points: readonly IAutoMovieVector3[] = props.points;
    const closed: boolean = props.closed ?? false;
    const least: number = closed ? 3 : 2;
    if (points.length < least)
      return refuseKernel(
        "points",
        "points",
        points.length,
        `Give at least ${least} points.`,
        { minimum: least, unit: "points" },
      );
    const spans: number = closed ? points.length : points.length - 1;
    for (let i: number = 0; i < spans; ++i) {
      const next: number = (i + 1) % points.length;
      if (AutoMovieEngineVector3.distance(points[i]!, points[next]!) === 0)
        return refuseKernel(
          "coincident",
          `points[${next}]`,
          0,
          "Drop one of the two equal consecutive points.",
        );
    }
    const tilt: readonly number[] =
      props.tilt ?? new Array<number>(points.length).fill(0);
    if (tilt.length !== points.length)
      return refuseKernel(
        "tilt",
        "tilt",
        tilt.length,
        "Give one tilt per point.",
        { minimum: points.length, maximum: points.length, unit: "tilts" },
      );
    const segments: IPathCubic[] = [];
    for (let i: number = 0; i < spans; ++i)
      segments.push(
        props.join === "straight"
          ? straightSegment(points[i]!, points[(i + 1) % points.length]!)
          : catmullRomSegment(
              neighbour(points, closed, i - 1),
              points[i]!,
              points[(i + 1) % points.length]!,
              neighbour(points, closed, i + 2),
            ),
      );
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      props.up ?? { x: 0, y: 1, z: 0 },
    );
    const across: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.cross(
        up,
        prepareCubic(segments[0]!).tangent(0),
      ),
    );
    if (!(across > Number.EPSILON))
      return refuseKernel(
        "up",
        "up",
        across,
        "Give an up direction across the path's first tangent.",
        { minimum: 0, unit: "sine of the angle to the tangent" },
      );
    const bake: IPathBake = bakeMotionPath(segments, up);
    const twist: number = closed ? closingTwist(bake) : 0;
    const placed: readonly IPlacedLeaf[] = bake.leaves.map(
      (leaf: IPathLeaf): IPlacedLeaf => ({
        leaf,
        sample: prepareLeafSample(bake, tilt, twist, leaf),
      }),
    );
    return {
      success: true,
      value: {
        length: bake.length,
        closed,
        at: prepareSample(bake.length, closed, placed),
        nearest: prepareNearest(segments, bake, placed),
      },
    };
  }

  /**
   * Reads a planned trajectory's route as a path with the plan's own distances.
   *
   * Use it to lay a chain, a train or a track belt along a route already
   * planned with time. No refusal.
   *
   * Follows the shared curve of Godot's `Path3D` and `PathFollow3D` (Godot
   * 7c97c29, `scene/3d/path_3d.cpp`, MIT).
   *
   * @param plan The planned trajectory.
   * @returns The path under the plan, its frame pitched with the grade.
   */
  export function fromPlan(plan: IAutoMovieMotionTrajectory.IPlan): IPrepared {
    const sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample =
      prepareRouteSample(plan);
    return {
      length: plan.length,
      closed: false,
      at: sampleAt,
      nearest: prepareRouteNearest(sampleAt, route(plan, sampleAt)),
    };
  }
}

/*
 * A reader of the sample on one leaf at its segment's `u`, which lies at
 * `distance`.
 */
interface ILeafSample {
  (u: number, distance: number): AutoMovieEngineMotionPath.ISample;
}

/*
 * One leaf with its sample reader.
 */
interface IPlacedLeaf {
  leaf: IPathLeaf;
  sample: ILeafSample;
}

/*
 * A point before or after the list: around a closed path, or mirrored past an
 * open one's end, as three.js continues its curve.
 */
function neighbour(
  points: readonly IAutoMovieVector3[],
  closed: boolean,
  index: number,
): IAutoMovieVector3 {
  const count: number = points.length;
  if (closed) return points[AutoMovieEngineMath.positiveModulo(index, count)]!;
  if (index < 0)
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(points[0]!, 2),
      points[1]!,
    );
  if (index >= count)
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(points[count - 1]!, 2),
      points[count - 2]!,
    );
  return points[index]!;
}

/*
 * The turn about the first tangent from the frame carried once around to the
 * first frame, degrees, which Godot's loop spreads along the length.
 */
function closingTwist(bake: IPathBake): number {
  const first: IPathLeaf = bake.leaves[0]!;
  const last: IPathLeaf = bake.leaves[bake.leaves.length - 1]!;
  const end: IAutoMovieVector3 = bake.cubics[last.segment]!.tangent(last.high);
  const around: IAutoMovieQuaternion = carry(
    carry(last.frame, last.tangent, end),
    end,
    first.tangent,
  );
  const left: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(around),
    first.frame,
  );
  return (
    (2 * Math.atan2(left.z, left.w)) / AutoMovieEngineQuaternion.DEG2RAD
  );
}

function prepareSample(
  length: number,
  closed: boolean,
  placed: readonly IPlacedLeaf[],
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  const after: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      placed.length,
      (index: number): number => placed[index]!.leaf.from,
    );
  const sampleLeaf = (
    index: number,
    distance: number,
  ): AutoMovieEngineMotionPath.ISample => {
    const { leaf, sample }: IPlacedLeaf = placed[index]!;
    return sample(leaf.ratio(distance - leaf.from), distance);
  };
  const inside = (distance: number): AutoMovieEngineMotionPath.ISample =>
    sampleLeaf(Math.max(0, after(distance) - 1), distance);
  if (closed)
    return (distance: number): AutoMovieEngineMotionPath.ISample =>
      inside(AutoMovieEngineMath.positiveModulo(distance, length));
  const start: AutoMovieEngineMotionPath.ISample = sampleLeaf(0, 0);
  const end: AutoMovieEngineMotionPath.ISample = sampleLeaf(
    placed.length - 1,
    length,
  );
  return (distance: number): AutoMovieEngineMotionPath.ISample =>
    distance < 0
      ? runOn(start, distance, distance)
      : distance > length
        ? runOn(end, distance, distance - length)
        : inside(distance);
}

/*
 * An end's sample carried straight on along its tangent.
 */
function runOn(
  end: AutoMovieEngineMotionPath.ISample,
  distance: number,
  past: number,
): AutoMovieEngineMotionPath.ISample {
  return {
    distance,
    point: AutoMovieEngineVector3.addScaled(end.point, end.tangent, past),
    tangent: { ...end.tangent },
    rotation: { ...end.rotation },
    curvature: { x: 0, y: 0, z: 0 },
  };
}

function prepareLeafSample(
  bake: IPathBake,
  tilt: readonly number[],
  twist: number,
  leaf: IPathLeaf,
): ILeafSample {
  const cubic: IPreparedCubic = bake.cubics[leaf.segment]!;
  const tilted: (u: number) => number = AutoMovieEngineEnvelope.prepareLerp(
    tilt[leaf.segment]!,
    tilt[(leaf.segment + 1) % tilt.length]!,
  );
  const roll: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
  return (u: number, distance: number): AutoMovieEngineMotionPath.ISample => {
    const velocity: IAutoMovieVector3 = cubic.first(u);
    const bend: IAutoMovieVector3 = cubic.second(u);
    const tangent: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(velocity);
    const square: number = AutoMovieEngineVector3.dot(velocity, velocity);
    const turn: number =
      tilted(u) + (twist * distance) / bake.length;
    return {
      distance,
      point: cubic.point(u),
      tangent,
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          carry(leaf.frame, leaf.tangent, tangent),
          roll(turn),
        ),
      ),
      curvature: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.addScaled(
          bend,
          velocity,
          -AutoMovieEngineVector3.dot(bend, velocity) / square,
        ),
        1 / square,
      ),
    };
  };
}

/*
 * The nearest place: on each segment whose control hull lies nearer than the
 * best so far, the roots of `(r(u) - p) . r'(u)`, a quintic, and the two ends.
 */
function prepareNearest(
  segments: readonly IPathCubic[],
  bake: IPathBake,
  placed: readonly IPlacedLeaf[],
): (point: IAutoMovieVector3) => AutoMovieEngineMotionPath.INearest {
  // Each segment's cubic, hull and quintic readers, and its first leaf.
  const lines: ISegmentLine[] = segments.map(
    (segment: IPathCubic, k: number): ISegmentLine => ({
      cubic: bake.cubics[k]!,
      hull: prepareHullDistanceSquared(segment),
      quintic: prepareNormalQuintic(segment),
      first: 0,
    }),
  );
  placed.forEach(({ leaf }: IPlacedLeaf, index: number): void => {
    if (index === 0 || placed[index - 1]!.leaf.segment !== leaf.segment)
      lines[leaf.segment]!.first = index;
  });
  return (point: IAutoMovieVector3): AutoMovieEngineMotionPath.INearest => {
    let best: number = Infinity;
    let segment: number = 0;
    let ratio: number = 0;
    for (const [k, line] of lines.entries()) {
      if (line.hull(point) >= best) continue;
      for (const u of [
        0,
        ...AutoMovieEngineMath.polynomialUnitRoots(line.quintic(point)),
        1,
      ]) {
        const place: IAutoMovieVector3 = line.cubic.point(u);
        const x: number = place.x - point.x;
        const y: number = place.y - point.y;
        const z: number = place.z - point.z;
        const squared: number = x * x + y * y + z * z;
        if (squared >= best) continue;
        best = squared;
        segment = k;
        ratio = u;
      }
    }
    let index: number = lines[segment]!.first;
    while (
      index + 1 < placed.length &&
      placed[index + 1]!.leaf.segment === segment &&
      placed[index]!.leaf.high <= ratio
    )
      ++index;
    const { leaf, sample }: IPlacedLeaf = placed[index]!;
    return {
      ...sample(ratio, leaf.from + lines[segment]!.cubic.length(leaf.low, ratio)),
      gap: Math.sqrt(best),
    };
  };
}

/*
 * One segment's cubic, its hull and normal-quintic readers and its first leaf.
 */
interface ISegmentLine {
  cubic: IPreparedCubic;
  hull: (point: IAutoMovieVector3) => number;
  quintic: (point: IAutoMovieVector3) => number[];
  first: number;
}

/*
 * The squared distance from a point to the box about a cubic's Bezier control
 * points, which hold the cubic: never more than the distance to the cubic.
 */
function prepareHullDistanceSquared(
  cubic: IPathCubic,
): (point: IAutoMovieVector3) => number {
  const x: (value: number) => number = prepareOutside(cubic.x);
  const y: (value: number) => number = prepareOutside(cubic.y);
  const z: (value: number) => number = prepareOutside(cubic.z);
  return (point: IAutoMovieVector3): number =>
    x(point.x) ** 2 + y(point.y) ** 2 + z(point.z) ** 2;
}

function prepareOutside(c: readonly number[]): (value: number) => number {
  const b0: number = c[0]!;
  const b1: number = b0 + c[1]! / 3;
  const b2: number = b1 + (c[1]! + c[2]!) / 3;
  const b3: number = b0 + c[1]! + c[2]! + c[3]!;
  const least: number = Math.min(b0, b1, b2, b3);
  const most: number = Math.max(b0, b1, b2, b3);
  return (value: number): number => Math.max(0, least - value, value - most);
}

/*
 * `(r(u) - p) . r'(u)` by ascending powers.
 */
function prepareNormalQuintic(
  cubic: IPathCubic,
): (point: IAutoMovieVector3) => number[] {
  const x: (p: number, out: readonly number[]) => number[] =
    prepareAccumulated(cubic.x);
  const y: (p: number, out: readonly number[]) => number[] =
    prepareAccumulated(cubic.y);
  const z: (p: number, out: readonly number[]) => number[] =
    prepareAccumulated(cubic.z);
  return (point: IAutoMovieVector3): number[] =>
    z(point.z, y(point.y, x(point.x, [0, 0, 0, 0, 0, 0])));
}

/*
 * A reader of the sum of one axis' products onto what the axes before it gave.
 */
function prepareAccumulated(
  c: readonly number[],
): (p: number, out: readonly number[]) => number[] {
  return (p: number, out: readonly number[]): number[] => {
    const sum: number[] = [...out];
    for (let i: number = 0; i < 4; ++i)
      for (let j: number = 1; j < 4; ++j)
        sum[i + j - 1]! += (i === 0 ? c[0]! - p : c[i]!) * j * c[j]!;
    return sum;
  };
}

/*
 * A place along the route, for the nearest read.
 */
interface IStop {
  distance: number;
  point: IAutoMovieVector3;
}

function prepareRouteSample(
  plan: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  return (distance: number): AutoMovieEngineMotionPath.ISample => {
    const on: number = Math.min(plan.length, Math.max(0, distance));
    const state: IAutoMovieMotionTrajectory.IState = plan.at(plan.when(on));
    const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      { x: 0, y: 0, z: 1 },
    );
    const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(facing, state.reverse ? -1 : 1),
    );
    const past: number = distance - on;
    // Seen from above the path bends by `curvature` to the left, (z, -x) of its
    // plan direction. Along the grade the same bend is spread over a longer run
    // by the square of the pitch's cosine.
    const flat: number = Math.hypot(tangent.x, tangent.z);
    const bend: number = past === 0 && flat > 0 ? state.curvature * flat : 0;
    return {
      distance,
      point: AutoMovieEngineVector3.addScaled(
        state.placement.translation,
        tangent,
        past,
      ),
      tangent,
      rotation: AutoMovieEngineQuaternion.normalize(
        state.reverse
          ? AutoMovieEngineQuaternion.multiply(
              state.placement.rotation,
              REVERSED,
            )
          : state.placement.rotation,
      ),
      curvature: { x: tangent.z * bend, y: 0, z: -tangent.x * bend },
    };
  };
}

/*
 * The half turn about +Y from the way the entity faces to the way it goes.
 */
const REVERSED: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };

/*
 * The route's knots, halved between until the quarters lie on the chord
 * within the position refinement, which an inflection at the middle cannot
 * pass.
 */
function route(
  plan: IAutoMovieMotionTrajectory.IPlan,
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
): IStop[] {
  const distances: number[] = [
    0,
    ...plan.knots.map((time: number): number => plan.at(time).distance),
    plan.length,
  ]
    .sort((a: number, b: number): number => a - b)
    .filter(
      (distance, index, sorted): boolean =>
        index === 0 || distance !== sorted[index - 1],
    );
  const stopAt: (distance: number) => IStop = prepareStop(sampleAt);
  const refine: (from: IStop, to: IStop) => IStop[] = prepareRefine(stopAt);
  const stops: IStop[] = [stopAt(distances[0]!)];
  for (let i: number = 1; i < distances.length; ++i)
    stops.push(...refine(stops[stops.length - 1]!, stopAt(distances[i]!)));
  return stops;
}

function prepareRefine(
  stopAt: (distance: number) => IStop,
): (from: IStop, to: IStop) => IStop[] {
  const refine = (from: IStop, to: IStop): IStop[] => {
    const middle: IStop = stopAt((from.distance + to.distance) / 2);
    const gap: (point: IAutoMovieVector3) => number =
      AutoMovieEngineMath.preparePointSegmentDistance(from.point, to.point);
    const off: boolean = [0.25, 0.5, 0.75].some(
      (ratio: number): boolean =>
        gap(
          stopAt(from.distance + ratio * (to.distance - from.distance)).point,
        ) > AutoMovieEngineFilmTolerance.REFINEMENT,
    );
    return off
      ? [...refine(from, middle), ...refine(middle, to)]
      : [middle, to];
  };
  return refine;
}

function prepareStop(
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
): (distance: number) => IStop {
  return (distance: number): IStop => ({
    distance,
    point: sampleAt(distance).point,
  });
}

/*
 * A straight piece of the route between two stops.
 */
interface IPiece {
  from: IStop;
  to: IStop;
  step: IAutoMovieVector3;
  square: number;
}

function prepareRouteNearest(
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
  stops: readonly IStop[],
): (point: IAutoMovieVector3) => AutoMovieEngineMotionPath.INearest {
  const pieces: readonly IPiece[] = stops
    .slice(1)
    .map((to: IStop, i: number): IPiece => {
      const from: IStop = stops[i]!;
      const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        to.point,
        from.point,
      );
      return { from, to, step, square: AutoMovieEngineVector3.dot(step, step) };
    });
  return (point: IAutoMovieVector3): AutoMovieEngineMotionPath.INearest => {
    let best: number = Infinity;
    let distance: number = 0;
    for (const { from, to, step, square } of pieces) {
      const along: number =
        square === 0
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(point, from.point),
                  step,
                ) / square,
              ),
            );
      const gap: number = AutoMovieEngineVector3.distance(
        point,
        AutoMovieEngineVector3.addScaled(from.point, step, along),
      );
      if (gap >= best) continue;
      best = gap;
      distance = from.distance + along * (to.distance - from.distance);
    }
    const sample: AutoMovieEngineMotionPath.ISample = sampleAt(distance);
    return {
      ...sample,
      gap: AutoMovieEngineVector3.distance(point, sample.point),
    };
  };
}
