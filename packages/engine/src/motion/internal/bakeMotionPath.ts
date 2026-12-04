import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { gaussLegendre8 } from "../../geometry/internal/gaussLegendre8";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { shortestArcBetween } from "../../internal/rotation/shortestArcBetween";
import type { catmullRomSegment } from "./catmullRomSegment";

/*
 * Cut the segments into leaves on which a cubic in distance gives the share
 * within the position refinement, and carry the frame along them without
 * twist: Godot's `Curve3D::_bake` (Godot 7c97c29,
 * `scene/resources/curve.cpp`, MIT), with Gauss-Legendre lengths and Hermite
 * shares in place of its even chords.
 *
 * Parameter up: A direction off the first tangent.
 */
export function bakeMotionPath(
  segments: readonly catmullRomSegment.IPathCubic[],
  up: IAutoMovieVector3,
): bakeMotionPath.IPathBake {
  const cubics: readonly bakeMotionPath.IPreparedCubic[] = segments.map(
    bakeMotionPath.prepareCubic,
  );
  const ranges: IRange[] = cubics.flatMap(
    (cubic: bakeMotionPath.IPreparedCubic, segment: number): IRange[] =>
      divide(cubic, segment, 0, 1),
  );
  const starts: number[] = [0];
  ranges.forEach((range: IRange, i: number): void => {
    starts.push(starts[i]! + range.length);
  });
  const leaves: bakeMotionPath.IPathLeaf[] = [];
  let frame: IAutoMovieQuaternion = IDENTITY;
  let heading: IAutoMovieVector3 | null = null;
  for (const [i, range] of ranges.entries()) {
    const cubic: bakeMotionPath.IPreparedCubic = cubics[range.segment]!;
    const start: IAutoMovieVector3 = cubic.tangent(range.low);
    const held: IAutoMovieQuaternion =
      heading === null
        ? bakeMotionPath.facing(start, up)
        : bakeMotionPath.carry(frame, heading, start);
    leaves.push({
      segment: range.segment,
      from: starts[i]!,
      low: range.low,
      high: range.high,
      ratio: prepareLeafShare(
        range.low,
        range.high,
        1 / cubic.speed(range.low),
        1 / cubic.speed(range.high),
        starts[i + 1]! - starts[i]!,
      ),
      tangent: start,
      frame: held,
    });
    heading = cubic.tangent(range.high);
    frame = bakeMotionPath.carry(held, start, heading);
  }
  return { cubics, length: starts[ranges.length]!, leaves };
}

export namespace bakeMotionPath {
  /*
   * A path's segments cut into leaves by arc length.
   */
  export interface IPathBake {
    cubics: readonly bakeMotionPath.IPreparedCubic[];
    length: number;
    leaves: readonly bakeMotionPath.IPathLeaf[];
  }

  /*
   * One leaf: a range of one segment measured by distance.
   */
  export interface IPathLeaf {
    /* The segment it lies in. */
    segment: number;

    /* The distance it begins at. */
    from: number;

    /* The segment's `u` at its two ends. */
    low: number;
    high: number;

    /* The segment's `u` at a distance past its start. */
    ratio: (distance: number) => number;

    /* Its unit tangent and untwisted frame at its start. */
    tangent: IAutoMovieVector3;
    frame: IAutoMovieQuaternion;
  }

  /*
   * The readers of one cubic by its `u`.
   */
  export interface IPreparedCubic {
    point: (u: number) => IAutoMovieVector3;
    first: (u: number) => IAutoMovieVector3;
    second: (u: number) => IAutoMovieVector3;
    tangent: (u: number) => IAutoMovieVector3;
    speed: (u: number) => number;

    /* The arc length between two places, by the eight-point rule. */
    length: (a: number, b: number) => number;

    /* Whether the cubic is straight and evenly run. */
    straight: boolean;
  }

  /*
   * The readers of a cubic: its value, its first and second derivative, its unit
   * tangent, its speed and the arc length between two places.
   */
  export function prepareCubic(cubic: catmullRomSegment.IPathCubic): bakeMotionPath.IPreparedCubic {
    const x: IPreparedAxis = prepareAxis(cubic.x);
    const y: IPreparedAxis = prepareAxis(cubic.y);
    const z: IPreparedAxis = prepareAxis(cubic.z);
    const first = (u: number): IAutoMovieVector3 => ({
      x: x.first(u),
      y: y.first(u),
      z: z.first(u),
    });
    const speed = (u: number): number =>
      Math.hypot(x.first(u), y.first(u), z.first(u));
    return {
      point: (u: number): IAutoMovieVector3 => ({
        x: x.value(u),
        y: y.value(u),
        z: z.value(u),
      }),
      first,
      second: (u: number): IAutoMovieVector3 => ({
        x: x.second(u),
        y: y.second(u),
        z: z.second(u),
      }),
      tangent: (u: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.normalize(first(u)),
      speed,
      length: (a: number, b: number): number => {
        const half: number = (b - a) / 2;
        const middle: number = (a + b) / 2;
        let sum: number = 0;
        for (let k: number = 0; k < gaussLegendre8.NODES.length; ++k)
          sum +=
            gaussLegendre8.WEIGHTS[k]! *
            speed(middle + half * gaussLegendre8.NODES[k]!);
        return sum * half;
      },
      straight:
        cubic.x[2] === 0 &&
        cubic.x[3] === 0 &&
        cubic.y[2] === 0 &&
        cubic.y[3] === 0 &&
        cubic.z[2] === 0 &&
        cubic.z[3] === 0,
    };
  }

  /*
   * The frame turned by the least rotation between two tangents.
   */
  export function carry(
    frame: IAutoMovieQuaternion,
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(shortestArcBetween(from, to), frame),
    );
  }

  /*
   * The frame whose +Z is a unit tangent and whose +Y leans toward `up`.
   */
  export function facing(
    tangent: IAutoMovieVector3,
    up: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const right: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(up, tangent),
    );
    return AutoMovieEngineMath.quaternionFromBasis(
      right,
      AutoMovieEngineVector3.cross(tangent, right),
      tangent,
    );
  }
}

/*
 * A reader of a leaf's `u` at a distance past its start: the cubic Hermite
 * through its ends with their rates by distance.
 */
function prepareLeafShare(
  low: number,
  high: number,
  lowRate: number,
  highRate: number,
  length: number,
): (distance: number) => number {
  const a: number = lowRate * length;
  const b: number = highRate * length;
  const rise: number = high - low;
  const second: number = 3 * rise - 2 * a - b;
  const third: number = a + b - 2 * rise;
  return (distance: number): number => {
    const u: number = distance / length;
    return low + u * (a + u * (second + u * third));
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

interface IRange {
  segment: number;
  low: number;
  high: number;
  length: number;
}

/*
 * A segment's leaves over a range of its `u`: halved until each half's cubic
 * is within the refinement at the range's quarters, and once more, where an
 * error of fourth order has fallen well below it between them too.
 */
function divide(
  cubic: bakeMotionPath.IPreparedCubic,
  segment: number,
  low: number,
  high: number,
): IRange[] {
  const middle: number = (low + high) / 2;
  const before: number = cubic.length(low, middle);
  const after: number = cubic.length(middle, high);
  if (within(cubic, low, high, before + after))
    return cubic.straight
      ? [{ segment, low, high, length: before + after }]
      : [
          { segment, low, high: middle, length: before },
          { segment, low: middle, high, length: after },
        ];
  return [
    ...divide(cubic, segment, low, middle),
    ...divide(cubic, segment, middle, high),
  ];
}

/*
 * Whether a range's quadrature and cubic are within the refinement.
 */
function within(
  cubic: bakeMotionPath.IPreparedCubic,
  low: number,
  high: number,
  length: number,
): boolean {
  if (
    Math.abs(cubic.length(low, high) - length) >
    AutoMovieEngineFilmTolerance.REFINEMENT
  )
    return false;
  const ratio: (distance: number) => number = prepareLeafShare(
    low,
    high,
    1 / cubic.speed(low),
    1 / cubic.speed(high),
    length,
  );
  for (const quarter of [0.25, 0.5, 0.75]) {
    if (
      !(
        Math.abs(
          cubic.length(low, ratio(quarter * length)) - quarter * length,
        ) <= AutoMovieEngineFilmTolerance.REFINEMENT
      )
    )
      return false;
  }
  return true;
}

interface IPreparedAxis {
  value: (u: number) => number;
  first: (u: number) => number;
  second: (u: number) => number;
}

/*
 * One axis' polynomial and its derivatives.
 */
function prepareAxis(c: readonly number[]): IPreparedAxis {
  const c0: number = c[0]!;
  const c1: number = c[1]!;
  const c2: number = c[2]!;
  const c3: number = c[3]!;
  const twice: number = 2 * c2;
  const six: number = 6 * c3;
  return {
    value: (u: number): number => c0 + u * (c1 + u * (c2 + u * c3)),
    first: (u: number): number => c1 + u * (twice + 3 * u * c3),
    second: (u: number): number => twice + six * u,
  };
}
