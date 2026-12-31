import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceDriftView } from "./ISurfaceDriftView";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { turnPlaced } from "./turnPlaced";

/**
 * Take the plane of touch into the frame of one surface.
 *
 * @param point World place of the gap on that surface.
 * @param normal World unit normal from A to B, square to `u` and `v`.
 */
export function viewSurfaceDrift(
  body: ISurfaceGapBody,
  side: 0 | 1,
  { placed, translationErrors }: ISurfaceGapWorkspace,
  point: IAutoMovieVector3,
  u: IAutoMovieVector3,
  v: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): ISurfaceDriftView {
  const at: number = 7 * side;
  const low: Float64Array = translationErrors[side];
  const turn = ({ x, y, z }: IAutoMovieVector3): Float64Array => {
    const out: Float64Array = new Float64Array(3);
    turnPlaced(placed, at, -1, x, y, z, out);
    return out;
  };
  const origin: Float64Array = turn({
    x: point.x - placed[at]! - low[0]!,
    y: point.y - placed[at + 1]! - low[1]!,
    z: point.z - placed[at + 2]! - low[2]!,
  });
  const { centre, reach } = body;
  const extent: number = reach +
    hypotBinary64(origin[0]! - centre[0]!, origin[1]! - centre[1]!, origin[2]! - centre[2]!);
  const size: number = extent + Math.abs(point.x) + Math.abs(point.y) + Math.abs(point.z) +
    Math.abs(placed[at]!) + Math.abs(placed[at + 1]!) + Math.abs(placed[at + 2]!) +
    Math.abs(centre[0]!) + Math.abs(centre[1]!) + Math.abs(centre[2]!);
  return {
    origin,
    u: turn(u),
    v: turn(v),
    normal: turn(normal),
    extent,
    // Two cross products and two sums for each frame, as separateCores counts them.
    rounding: 128 * (Number.EPSILON * size + Number.MIN_VALUE),
  };
}
