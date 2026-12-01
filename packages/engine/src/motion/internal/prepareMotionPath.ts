import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { lerpEnvelope } from "../../math/internal/lerpEnvelope";
import {
  polynomialUnitRootsMath,
} from "../../math/internal/polynomialUnitRootsMath";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import type { AutoMovieEngineMotionPath } from "../AutoMovieEngineMotionPath";
import type { IAutoMovieEnginePrepared } from "../IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";
import type { IPathBake } from "./bakeMotionPath";
import {
  bakeMotionPath,
  carry,
  cubicFirst,
  cubicLength,
  cubicPoint,
  cubicSecond,
  leafShare,
} from "./bakeMotionPath";
import type { IPathCubic } from "./catmullRomSegment";
import { catmullRomSegment, straightSegment } from "./catmullRomSegment";
import { refuseKernel } from "./refuseKernel";

/*
 * Prepare a path through points, measured by arc length.
 */
export function prepareMotionPath(
  props: AutoMovieEngineMotionPath.IProps,
):
  | IAutoMovieEnginePrepared<AutoMovieEngineMotionPath.IPrepared>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionPath.RefusalKind> {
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
      AutoMovieEngineVector3.normalize(cubicFirst(segments[0]!, 0)),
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
  const route: IRoute = {
    bake,
    closed,
    tilt,
    twist: closed ? closingTwist(bake) : 0,
  };
  return {
    success: true,
    value: {
      length: bake.length,
      closed,
      at: (distance: number): AutoMovieEngineMotionPath.ISample =>
        sampleAt(route, distance),
      nearest: (
        point: IAutoMovieVector3,
      ): AutoMovieEngineMotionPath.INearest => nearestTo(route, point),
    },
  };
}

interface IRoute {
  bake: IPathBake;
  closed: boolean;

  /* The authored turn about the tangent at each point, degrees. */
  tilt: readonly number[];

  /* The turn that brings the carried frame back to its start, degrees. */
  twist: number;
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
  const last: number = bake.from.length - 1;
  const end: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    cubicFirst(bake.segments[bake.segment[last]!]!, bake.high[last]!),
  );
  const around: IAutoMovieQuaternion = carry(
    carry(bake.frames[last]!, bake.tangents[last]!, end),
    end,
    bake.tangents[0]!,
  );
  const left: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(around),
    bake.frames[0]!,
  );
  return (
    (2 * Math.atan2(left.z, left.w)) / AutoMovieEngineQuaternion.DEG2RAD
  );
}

function sampleAt(
  route: IRoute,
  distance: number,
): AutoMovieEngineMotionPath.ISample {
  const bake: IPathBake = route.bake;
  if (route.closed) {
    const wrapped: number = AutoMovieEngineMath.positiveModulo(
      distance,
      bake.length,
    );
    return sampleLeaf(route, leafAt(bake, wrapped), wrapped);
  }
  if (distance < 0)
    return runOn(sampleLeaf(route, 0, 0), distance, distance);
  if (distance > bake.length)
    return runOn(
      sampleLeaf(route, bake.from.length - 1, bake.length),
      distance,
      distance - bake.length,
    );
  return sampleLeaf(route, leafAt(bake, distance), distance);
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
    tangent: end.tangent,
    rotation: end.rotation,
    curvature: { x: 0, y: 0, z: 0 },
  };
}

function leafAt(bake: IPathBake, distance: number): number {
  return Math.max(
    0,
    AutoMovieEngineKeyframeSearch.firstAfter(
      bake.from.length,
      (index: number): number => bake.from[index]!,
      distance,
    ) - 1,
  );
}

function leafEnd(bake: IPathBake, leaf: number): number {
  return leaf + 1 < bake.from.length ? bake.from[leaf + 1]! : bake.length;
}

function sampleLeaf(
  route: IRoute,
  leaf: number,
  distance: number,
): AutoMovieEngineMotionPath.ISample {
  const bake: IPathBake = route.bake;
  return sampleShare(
    route,
    leaf,
    leafShare(
      bake.low[leaf]!,
      bake.high[leaf]!,
      bake.lowRate[leaf]!,
      bake.highRate[leaf]!,
      leafEnd(bake, leaf) - bake.from[leaf]!,
      distance - bake.from[leaf]!,
    ),
    distance,
  );
}

function sampleShare(
  route: IRoute,
  leaf: number,
  share: number,
  distance: number,
): AutoMovieEngineMotionPath.ISample {
  const bake: IPathBake = route.bake;
  const segment: number = bake.segment[leaf]!;
  const cubic: IPathCubic = bake.segments[segment]!;
  const velocity: IAutoMovieVector3 = cubicFirst(cubic, share);
  const bend: IAutoMovieVector3 = cubicSecond(cubic, share);
  const tangent: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(velocity);
  const square: number = AutoMovieEngineVector3.dot(velocity, velocity);
  const turn: number =
    lerpEnvelope(
      route.tilt[segment]!,
      route.tilt[(segment + 1) % route.tilt.length]!,
      share,
    ) +
    (route.twist * distance) / bake.length;
  return {
    distance,
    point: cubicPoint(cubic, share),
    tangent,
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        carry(bake.frames[leaf]!, bake.tangents[leaf]!, tangent),
        AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 0, z: 1 }, turn),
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
}

/*
 * The nearest place: on each segment whose control hull lies nearer than the
 * best so far, the roots of `(r(u) - p) . r'(u)`, a quintic, and the two ends.
 */
function nearestTo(
  route: IRoute,
  point: IAutoMovieVector3,
): AutoMovieEngineMotionPath.INearest {
  const bake: IPathBake = route.bake;
  let best: number = Infinity;
  let at: number = 0;
  let share: number = 0;
  bake.segments.forEach((cubic: IPathCubic, segment: number): void => {
    if (hullDistanceSquared(cubic, point) >= best) return;
    for (const u of [0, ...polynomialUnitRootsMath(normalQuintic(cubic, point)), 1]) {
      const place: IAutoMovieVector3 = cubicPoint(cubic, u);
      const x: number = place.x - point.x;
      const y: number = place.y - point.y;
      const z: number = place.z - point.z;
      const squared: number = x * x + y * y + z * z;
      if (squared >= best) continue;
      best = squared;
      at = segment;
      share = u;
    }
  });
  let leaf: number = 0;
  while (
    leaf + 1 < bake.from.length &&
    (bake.segment[leaf]! < at ||
      (bake.segment[leaf + 1] === at && bake.high[leaf]! <= share))
  )
    ++leaf;
  return {
    ...sampleShare(
      route,
      leaf,
      share,
      bake.from[leaf]! +
        cubicLength(bake.segments[at]!, bake.low[leaf]!, share),
    ),
    gap: Math.sqrt(best),
  };
}

/*
 * The squared distance from a point to the box about a cubic's Bezier control
 * points, which hold the cubic: never more than the distance to the cubic.
 */
function hullDistanceSquared(
  cubic: IPathCubic,
  point: IAutoMovieVector3,
): number {
  return (
    outside(cubic.x, point.x) ** 2 +
    outside(cubic.y, point.y) ** 2 +
    outside(cubic.z, point.z) ** 2
  );
}

function outside(c: readonly number[], x: number): number {
  const b0: number = c[0]!;
  const b1: number = b0 + c[1]! / 3;
  const b2: number = b1 + (c[1]! + c[2]!) / 3;
  const b3: number = b0 + c[1]! + c[2]! + c[3]!;
  return Math.max(
    0,
    Math.min(b0, b1, b2, b3) - x,
    x - Math.max(b0, b1, b2, b3),
  );
}

/*
 * `(r(u) - p) . r'(u)` by ascending powers.
 */
function normalQuintic(
  cubic: IPathCubic,
  point: IAutoMovieVector3,
): number[] {
  const out: number[] = [0, 0, 0, 0, 0, 0];
  accumulate(out, cubic.x, point.x);
  accumulate(out, cubic.y, point.y);
  accumulate(out, cubic.z, point.z);
  return out;
}

function accumulate(out: number[], c: readonly number[], p: number): void {
  for (let i: number = 0; i < 4; ++i)
    for (let j: number = 1; j < 4; ++j)
      out[i + j - 1]! += (i === 0 ? c[0]! - p : c[i]!) * j * c[j]!;
}
