import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { IDENTITY } from "../motion-chain/IDENTITY";
import type { ILeafRange } from "./bake-motion-path/ILeafRange";
import { divideLeafRanges } from "./bake-motion-path/divideLeafRanges";
import { prepareLeafShare } from "./bake-motion-path/prepareLeafShare";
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
  const ranges: ILeafRange[] = cubics.flatMap(
    (cubic: IBakeMotionPathPreparedCubic, segment: number): ILeafRange[] =>
      divideLeafRanges(cubic, segment, 0, 1),
  );
  const starts: number[] = [0];
  ranges.forEach((range: ILeafRange, i: number): void => {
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
