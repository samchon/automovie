import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { gaussLegendre8 } from "../../geometry/internal/gaussLegendre8";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMathRotation } from "../../math/internal/AutoMovieEngineMathRotation";
import { quaternionFromBasis } from "../../math/internal/quaternionFromBasis";
import type { IPathCubic } from "./catmullRomSegment";

/*
 * A path's segments cut into leaves by arc length. Leaf `i` covers the
 * distances from `from[i]` to `from[i + 1]`, or to `length` for the last.
 */
export interface IPathBake {
  segments: readonly IPathCubic[];
  length: number;

  /* The distance each leaf begins at, increasing. */
  from: Float64Array;

  /* The segment each leaf lies in. */
  segment: Int32Array;

  /* Each leaf's share at its two ends. */
  low: Float64Array;
  high: Float64Array;

  /* The share's rate by distance at each leaf's two ends. */
  lowRate: Float64Array;
  highRate: Float64Array;

  /* Each leaf's unit tangent and untwisted frame at its start. */
  tangents: readonly IAutoMovieVector3[];
  frames: readonly IAutoMovieQuaternion[];
}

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
  segments: readonly IPathCubic[],
  up: IAutoMovieVector3,
): IPathBake {
  const leaves: ILeaf[] = segments.flatMap(
    (cubic: IPathCubic, segment: number): ILeaf[] =>
      divide(cubic, segment, 0, 1),
  );
  const count: number = leaves.length;
  const from: Float64Array = new Float64Array(count);
  const tangents: IAutoMovieVector3[] = [];
  const frames: IAutoMovieQuaternion[] = [];
  let length: number = 0;
  let frame: IAutoMovieQuaternion = IDENTITY;
  let heading: IAutoMovieVector3 | null = null;
  leaves.forEach((leaf: ILeaf, i: number): void => {
    from[i] = length;
    length += leaf.length;
    const cubic: IPathCubic = segments[leaf.segment]!;
    const start: IAutoMovieVector3 = tangentOf(cubic, leaf.low);
    frame =
      heading === null ? facing(start, up) : carry(frame, heading, start);
    tangents.push(start);
    frames.push(frame);
    heading = tangentOf(cubic, leaf.high);
    frame = carry(frame, start, heading);
  });
  const rates = (pick: (leaf: ILeaf) => number): Float64Array =>
    Float64Array.from(leaves, pick);
  return {
    segments,
    length,
    from,
    segment: Int32Array.from(leaves, (leaf: ILeaf): number => leaf.segment),
    low: rates((leaf: ILeaf): number => leaf.low),
    high: rates((leaf: ILeaf): number => leaf.high),
    lowRate: rates(
      (leaf: ILeaf): number => 1 / speedOf(segments[leaf.segment]!, leaf.low),
    ),
    highRate: rates(
      (leaf: ILeaf): number => 1 / speedOf(segments[leaf.segment]!, leaf.high),
    ),
    tangents,
    frames,
  };
}

/*
 * The cubic's value and its first or second derivative at a share.
 */
export function cubicPoint(cubic: IPathCubic, u: number): IAutoMovieVector3 {
  return {
    x: value(cubic.x, u),
    y: value(cubic.y, u),
    z: value(cubic.z, u),
  };
}
export function cubicFirst(cubic: IPathCubic, u: number): IAutoMovieVector3 {
  return {
    x: first(cubic.x, u),
    y: first(cubic.y, u),
    z: first(cubic.z, u),
  };
}
export function cubicSecond(cubic: IPathCubic, u: number): IAutoMovieVector3 {
  return {
    x: 2 * cubic.x[2]! + 6 * cubic.x[3]! * u,
    y: 2 * cubic.y[2]! + 6 * cubic.y[3]! * u,
    z: 2 * cubic.z[2]! + 6 * cubic.z[3]! * u,
  };
}

/*
 * The arc length between two shares of one cubic, by the eight-point rule.
 */
export function cubicLength(cubic: IPathCubic, a: number, b: number): number {
  const half: number = (b - a) / 2;
  const middle: number = (a + b) / 2;
  let sum: number = 0;
  for (let k: number = 0; k < gaussLegendre8.NODES.length; ++k)
    sum +=
      gaussLegendre8.WEIGHTS[k]! *
      speedOf(cubic, middle + half * gaussLegendre8.NODES[k]!);
  return sum * half;
}

/*
 * A leaf's share at a distance past its start: the cubic Hermite through its
 * end shares with their rates by distance.
 */
export function leafShare(
  low: number,
  high: number,
  lowRate: number,
  highRate: number,
  length: number,
  distance: number,
): number {
  const t: number = distance / length;
  const a: number = lowRate * length;
  const b: number = highRate * length;
  const rise: number = high - low;
  return low + t * (a + t * (3 * rise - 2 * a - b + t * (a + b - 2 * rise)));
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
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineMathRotation.rotationBetween(from, to),
      frame,
    ),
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
  return quaternionFromBasis(
    right,
    AutoMovieEngineVector3.cross(tangent, right),
    tangent,
  );
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

interface ILeaf {
  segment: number;
  low: number;
  high: number;
  length: number;
}

/*
 * A segment's leaves over a range of shares: halved until each half's share
 * cubic is within the refinement at the range's quarters, and once more, where
 * an error of fourth order has fallen well below it between them too.
 */
function divide(
  cubic: IPathCubic,
  segment: number,
  low: number,
  high: number,
): ILeaf[] {
  const middle: number = (low + high) / 2;
  const before: number = cubicLength(cubic, low, middle);
  const after: number = cubicLength(cubic, middle, high);
  if (within(cubic, low, high, before + after))
    return cubic.x[2] === 0 &&
      cubic.x[3] === 0 &&
      cubic.y[2] === 0 &&
      cubic.y[3] === 0 &&
      cubic.z[2] === 0 &&
      cubic.z[3] === 0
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
 * Whether a range's quadrature and share cubic are within the refinement.
 */
function within(
  cubic: IPathCubic,
  low: number,
  high: number,
  length: number,
): boolean {
  if (
    Math.abs(cubicLength(cubic, low, high) - length) >
    AutoMovieEngineFilmTolerance.REFINEMENT
  )
    return false;
  const lowRate: number = 1 / speedOf(cubic, low);
  const highRate: number = 1 / speedOf(cubic, high);
  for (const quarter of [0.25, 0.5, 0.75]) {
    const share: number = leafShare(
      low,
      high,
      lowRate,
      highRate,
      length,
      quarter * length,
    );
    if (
      !(
        Math.abs(cubicLength(cubic, low, share) - quarter * length) <=
        AutoMovieEngineFilmTolerance.REFINEMENT
      )
    )
      return false;
  }
  return true;
}

function tangentOf(cubic: IPathCubic, u: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.normalize(cubicFirst(cubic, u));
}

function speedOf(cubic: IPathCubic, u: number): number {
  return Math.hypot(
    first(cubic.x, u),
    first(cubic.y, u),
    first(cubic.z, u),
  );
}

function value(c: readonly number[], u: number): number {
  return c[0]! + u * (c[1]! + u * (c[2]! + u * c[3]!));
}

function first(c: readonly number[], u: number): number {
  return c[1]! + u * (2 * c[2]! + 3 * u * c[3]!);
}
