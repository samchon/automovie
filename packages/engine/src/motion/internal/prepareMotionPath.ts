import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineEnvelope } from "../AutoMovieEngineEnvelope";
import type { AutoMovieEngineMotionPath } from "../AutoMovieEngineMotionPath";
import type { IAutoMovieEnginePrepared } from "../IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";
import type { IPathBake, IPathLeaf, IPreparedCubic } from "./bakeMotionPath";
import { bakeMotionPath, carry, prepareCubic } from "./bakeMotionPath";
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
  const samples: readonly ILeafSample[] = bake.leaves.map(
    (leaf: IPathLeaf): ILeafSample =>
      prepareLeafSample(bake, tilt, twist, leaf),
  );
  return {
    success: true,
    value: {
      length: bake.length,
      closed,
      at: prepareSample(bake, closed, samples),
      nearest: prepareNearest(segments, bake, samples),
    },
  };
}

/*
 * A reader of the sample on one leaf at its segment's `u`, which lies at
 * `distance`.
 */
interface ILeafSample {
  (u: number, distance: number): AutoMovieEngineMotionPath.ISample;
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
  bake: IPathBake,
  closed: boolean,
  samples: readonly ILeafSample[],
): (distance: number) => AutoMovieEngineMotionPath.ISample {
  const { leaves, length }: IPathBake = bake;
  const after: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      leaves.length,
      (index: number): number => leaves[index]!.from,
    );
  const sampleLeaf = (
    index: number,
    distance: number,
  ): AutoMovieEngineMotionPath.ISample => {
    const leaf: IPathLeaf = leaves[index]!;
    return samples[index]!(leaf.ratio(distance - leaf.from), distance);
  };
  const inside = (distance: number): AutoMovieEngineMotionPath.ISample =>
    sampleLeaf(Math.max(0, after(distance) - 1), distance);
  if (closed)
    return (distance: number): AutoMovieEngineMotionPath.ISample =>
      inside(AutoMovieEngineMath.positiveModulo(distance, length));
  const start: AutoMovieEngineMotionPath.ISample = sampleLeaf(0, 0);
  const end: AutoMovieEngineMotionPath.ISample = sampleLeaf(
    leaves.length - 1,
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
    tangent: end.tangent,
    rotation: end.rotation,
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
  const rolled: (degrees: number) => IAutoMovieQuaternion =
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
          rolled(turn),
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
  samples: readonly ILeafSample[],
): (point: IAutoMovieVector3) => AutoMovieEngineMotionPath.INearest {
  const { cubics, leaves }: IPathBake = bake;
  const hulls: readonly ((point: IAutoMovieVector3) => number)[] =
    segments.map(prepareHullDistanceSquared);
  const quintics: readonly ((point: IAutoMovieVector3) => number[])[] =
    segments.map(prepareNormalQuintic);
  // The first leaf of each segment.
  const starts: number[] = [];
  leaves.forEach(({ segment }: IPathLeaf, index: number): void => {
    if (index === 0 || leaves[index - 1]!.segment !== segment)
      starts.push(index);
  });
  return (point: IAutoMovieVector3): AutoMovieEngineMotionPath.INearest => {
    let best: number = Infinity;
    let segment: number = 0;
    let ratio: number = 0;
    for (let k: number = 0; k < cubics.length; ++k) {
      if (hulls[k]!(point) >= best) continue;
      for (const u of [
        0,
        ...AutoMovieEngineMath.polynomialUnitRoots(quintics[k]!(point)),
        1,
      ]) {
        const place: IAutoMovieVector3 = cubics[k]!.point(u);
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
    let index: number = starts[segment]!;
    while (
      index + 1 < leaves.length &&
      leaves[index + 1]!.segment === segment &&
      leaves[index]!.high <= ratio
    )
      ++index;
    const leaf: IPathLeaf = leaves[index]!;
    return {
      ...samples[index]!(
        ratio,
        leaf.from + cubics[segment]!.length(leaf.low, ratio),
      ),
      gap: Math.sqrt(best),
    };
  };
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
