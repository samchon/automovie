import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import type { IPathCubic as ICatmullRomSegmentPathCubic } from "./catmull-rom-segment/IPathCubic";
import type { IPathBake as IBakeMotionPathPathBake } from "./bake-motion-path/IPathBake";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./bake-motion-path/IPreparedCubic";
import { prepareCubic as bakeMotionPathPrepareCubic } from "./bake-motion-path/prepareCubic";
import type { IPathLeaf as IBakeMotionPathPathLeaf } from "./bake-motion-path/IPathLeaf";
import { facing as bakeMotionPathFacing } from "./bake-motion-path/facing";
import { carry as bakeMotionPathCarry } from "./bake-motion-path/carry";

/**
 * Cut the segments into leaves on which a cubic in distance gives the share
 * within the position refinement, and carry the frame along them without
 * twist: Godot's `Curve3D::_bake` (Godot 7c97c29,
 * `scene/resources/curve.cpp`, MIT), with Gauss-Legendre lengths and Hermite
 * shares in place of its even chords.
 *
 * Parameter up: A direction off the first tangent.
 */
export function bakeMotionPath(
  segments: readonly ICatmullRomSegmentPathCubic[],
  up: IAutoMovieVector3,
): IBakeMotionPathPathBake {
  const cubics: readonly IBakeMotionPathPreparedCubic[] = segments.map(
    bakeMotionPathPrepareCubic,
  );
  const ranges: IRange[] = cubics.flatMap(
    (cubic: IBakeMotionPathPreparedCubic, segment: number): IRange[] =>
      divide(cubic, segment, 0, 1),
  );
  const starts: number[] = [0];
  ranges.forEach((range: IRange, i: number): void => {
    starts.push(starts[i]! + range.length);
  });
  const leaves: IBakeMotionPathPathLeaf[] = [];
  let frame: IAutoMovieQuaternion = IDENTITY;
  let heading: IAutoMovieVector3 | null = null;
  for (const [i, range] of ranges.entries()) {
    const cubic: IBakeMotionPathPreparedCubic = cubics[range.segment]!;
    const start: IAutoMovieVector3 = cubic.tangent(range.low);
    const held: IAutoMovieQuaternion =
      heading === null
        ? bakeMotionPathFacing(start, up)
        : bakeMotionPathCarry(frame, heading, start);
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
    frame = bakeMotionPathCarry(held, start, heading);
  }
  return { cubics, length: starts[ranges.length]!, leaves };
}

/**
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

/**
 * A segment's leaves over a range of its `u`: halved until each half's cubic
 * is within the refinement at the range's quarters, and once more, where an
 * error of fourth order has fallen well below it between them too.
 */
function divide(
  cubic: IBakeMotionPathPreparedCubic,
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

/**
 * Whether a range's quadrature and cubic are within the refinement.
 */
function within(
  cubic: IBakeMotionPathPreparedCubic,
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
