import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { pointSegmentParameter } from "../math/internal/pointSegmentParameter";
import { prepareShortestArcTurn } from "../math/internal/prepareShortestArcTurn";
import { AutoMovieEngineEnvelope } from "./AutoMovieEngineEnvelope";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { bakeMotionPath } from "./internal/bakeMotionPath";
import { catmullRomSegment } from "./internal/catmullRomSegment";
import { refuseKernel } from "./internal/refuseKernel";

/** Read a spatial curve by arc length in metres. */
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
   * A read uses one binary search and a baked inverse arc-length cubic.
   * Nearest-point queries solve a quintic for each segment whose hull can
   * contain a closer point. Tilt is linear in the segment parameter.
   *
   * A smooth path is the centripetal Catmull-Rom curve of three.js
   * `initNonuniformCatmullRom` (r160, `src/extras/curves/CatmullRomCurve3.js`, MIT).
   * The bake follows Godot's `Curve3D::_bake` and `sample_baked_with_rotation`
   * (7c97c297793c, `scene/resources/curve.cpp`, MIT). Closed paths distribute
   * closure twist by arc length.
   *
   * @param props The points, their join, closing, up direction and tilts.
   * @returns The path, or a refusal: `points` for fewer than two, or fewer than
   *   three when closed (give more); `coincident` for equal consecutive points
   *   (drop one); `tilt` for tilts not one per point (give one each); `up` for
   *   an up along the first tangent (give one across it).
   */
  export function prepare(
    props: IProps,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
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
    const segments: catmullRomSegment.IPathCubic[] = [];
    for (let i: number = 0; i < spans; ++i)
      segments.push(
        props.join === "straight"
          ? catmullRomSegment.straightSegment(points[i]!, points[(i + 1) % points.length]!)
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
        bakeMotionPath.prepareCubic(segments[0]!).tangent(0),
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
    const bake: bakeMotionPath.IPathBake = bakeMotionPath(segments, up);
    const twistPerMetre: number = closed ? closingTwist(bake) / bake.length : 0;
    const roll: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 });
    const tilted: readonly ((u: number) => number)[] = segments.map(
      (_: catmullRomSegment.IPathCubic, index: number): ((u: number) => number) =>
        AutoMovieEngineEnvelope.prepareLerp(
          tilt[index]!,
          tilt[(index + 1) % tilt.length]!,
        ),
    );
    const placed: readonly IPlacedLeaf[] = bake.leaves.map(
      (leaf: bakeMotionPath.IPathLeaf): IPlacedLeaf => ({
        leaf,
        sample: prepareLeafSample(
          leaf,
          bake.cubics[leaf.segment]!,
          tilted[leaf.segment]!,
          twistPerMetre,
          roll,
        ),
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
  leaf: bakeMotionPath.IPathLeaf;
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
function closingTwist(bake: bakeMotionPath.IPathBake): number {
  const first: bakeMotionPath.IPathLeaf = bake.leaves[0]!;
  const last: bakeMotionPath.IPathLeaf = bake.leaves[bake.leaves.length - 1]!;
  const end: IAutoMovieVector3 = bake.cubics[last.segment]!.tangent(last.high);
  const around: IAutoMovieQuaternion = bakeMotionPath.carry(
    bakeMotionPath.carry(last.frame, last.tangent, end),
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
  const before: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRunOn(sampleLeaf(0, 0));
  const afterEnd: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRunOn(sampleLeaf(placed.length - 1, length));
  return (distance: number): AutoMovieEngineMotionPath.ISample =>
    distance < 0
      ? before(distance)
      : distance > length
        ? afterEnd(distance)
        : inside(distance);
}

/** Extend an endpoint on its tangent. */
function prepareRunOn(
  end: AutoMovieEngineMotionPath.ISample,
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  const boundary: number = end.distance;
  return (distance: number): AutoMovieEngineMotionPath.ISample => ({
    distance,
    point: AutoMovieEngineVector3.addScaled(
      end.point,
      end.tangent,
      distance - boundary,
    ),
    tangent: { ...end.tangent },
    rotation: { ...end.rotation },
    curvature: { x: 0, y: 0, z: 0 },
  });
}

function prepareLeafSample(
  leaf: bakeMotionPath.IPathLeaf,
  cubic: bakeMotionPath.IPreparedCubic,
  tilted: (u: number) => number,
  twistPerMetre: number,
  roll: (degrees: number) => IAutoMovieQuaternion,
): ILeafSample {
  const { frame, tangent: initialTangent }: bakeMotionPath.IPathLeaf = leaf;
  const turnTo: (to: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareShortestArcTurn(AutoMovieEngineVector3.normalize(initialTangent));
  return (u: number, distance: number): AutoMovieEngineMotionPath.ISample => {
    const velocity: IAutoMovieVector3 = cubic.first(u);
    const bend: IAutoMovieVector3 = cubic.second(u);
    const tangent: IAutoMovieVector3 =
      AutoMovieEngineVector3.normalize(velocity);
    const square: number = AutoMovieEngineVector3.dot(velocity, velocity);
    const turn: number = tilted(u) + twistPerMetre * distance;
    const carried: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        turnTo(AutoMovieEngineVector3.normalize(tangent)),
        frame,
      ),
    );
    return {
      distance,
      point: cubic.point(u),
      tangent,
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          carried,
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
  segments: readonly catmullRomSegment.IPathCubic[],
  bake: bakeMotionPath.IPathBake,
  placed: readonly IPlacedLeaf[],
): (point: IAutoMovieVector3) => AutoMovieEngineMotionPath.INearest {
  let next: number = 0;
  const lines: ISegmentLine[] = segments.map(
    (segment: catmullRomSegment.IPathCubic, k: number): ISegmentLine => {
      const first: number = next;
      while (next < placed.length && placed[next]!.leaf.segment === k) ++next;
      const count: number = next - first;
      const firstAfter: (u: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          count,
          (index: number): number => placed[first + index]!.leaf.high,
        );
      return {
        cubic: bake.cubics[k]!,
        hull: prepareHullDistanceSquared(segment),
        quintic: prepareNormalQuintic(segment),
        leafAt: (u: number): IPlacedLeaf =>
          placed[first + Math.min(count - 1, firstAfter(u))]!,
      };
    },
  );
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
    const line: ISegmentLine = lines[segment]!;
    const { leaf, sample }: IPlacedLeaf = line.leafAt(ratio);
    return {
      ...sample(ratio, leaf.from + line.cubic.length(leaf.low, ratio)),
      gap: Math.sqrt(best),
    };
  };
}

/*
 * One segment's cubic and the readers used for its nearest-point query.
 */
interface ISegmentLine {
  cubic: bakeMotionPath.IPreparedCubic;
  hull: (point: IAutoMovieVector3) => number;
  quintic: (point: IAutoMovieVector3) => number[];
  leafAt: (u: number) => IPlacedLeaf;
}

/*
 * The squared distance from a point to the box about a cubic's Bezier control
 * points, which hold the cubic: never more than the distance to the cubic.
 */
function prepareHullDistanceSquared(
  cubic: catmullRomSegment.IPathCubic,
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
  cubic: catmullRomSegment.IPathCubic,
): (point: IAutoMovieVector3) => number[] {
  const x: AccumulateAxis = prepareAccumulated(cubic.x);
  const y: AccumulateAxis = prepareAccumulated(cubic.y);
  const z: AccumulateAxis = prepareAccumulated(cubic.z);
  return (point: IAutoMovieVector3): number[] => {
    const coefficients: number[] = [0, 0, 0, 0, 0, 0];
    x(point.x, coefficients);
    y(point.y, coefficients);
    z(point.z, coefficients);
    return coefficients;
  };
}

type AccumulateAxis = (p: number, coefficients: number[]) => void;

/** Prepare the query-independent terms of one axis' polynomial product. */
function prepareAccumulated(c: readonly number[]): AccumulateAxis {
  const origin: number = c[0]!;
  const linear: number = c[1]!;
  const quadratic: number = c[2]!;
  const cubic: number = c[3]!;
  const fixed: number[][] = [];
  for (let i: number = 1; i < 4; ++i)
    fixed.push([c[i]! * linear, c[i]! * 2 * quadratic, c[i]! * 3 * cubic]);
  return (p: number, coefficients: number[]): void => {
    const offset: number = origin - p;
    coefficients[0]! += offset * linear;
    coefficients[1]! += offset * 2 * quadratic;
    coefficients[2]! += offset * 3 * cubic;
    for (let i: number = 0; i < fixed.length; ++i)
      for (let j: number = 0; j < fixed[i]!.length; ++j)
        coefficients[i + j + 1]! += fixed[i]![j]!;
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
  const length: number = plan.length;
  function inside(distance: number): AutoMovieEngineMotionPath.ISample {
    const state: IAutoMovieMotionTrajectory.IState = plan.at(plan.when(distance));
    const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      { x: 0, y: 0, z: 1 },
    );
    const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.scale(facing, state.reverse ? -1 : 1),
    );
    // Seen from above the path bends by `curvature` to the left, (z, -x) of its
    // plan direction. Along the grade the same bend is spread over a longer run
    // by the square of the pitch's cosine.
    const flat: number = Math.hypot(tangent.x, tangent.z);
    const bend: number = flat > 0 ? state.curvature * flat : 0;
    return {
      distance,
      point: { ...state.placement.translation },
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
  }
  const first: AutoMovieEngineMotionPath.ISample = inside(0);
  const last: AutoMovieEngineMotionPath.ISample =
    length === 0 ? first : inside(length);
  const before: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRunOn(first);
  const after: (distance: number) => AutoMovieEngineMotionPath.ISample =
    prepareRunOn(last);
  return (distance: number): AutoMovieEngineMotionPath.ISample =>
    distance < 0
      ? before(distance)
      : distance > length
        ? after(distance)
        : inside(distance);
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
    const offChord: (point: IAutoMovieVector3) => boolean =
      pointSegmentParameter.preparePointSegmentExceeds(
        from.point,
        to.point,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      );
    const span: number = to.distance - from.distance;
    const off: boolean =
      offChord(middle.point) ||
      offChord(stopAt(from.distance + 0.25 * span).point) ||
      offChord(stopAt(from.distance + 0.75 * span).point);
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
