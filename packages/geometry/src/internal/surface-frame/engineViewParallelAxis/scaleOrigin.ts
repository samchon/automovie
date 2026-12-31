import type { IAutoMovieViewParallelAxis } from "../../../geometry/loft/IAutoMovieViewParallelAxis";
import { AutoMovieGeometryViewOutline } from "../../../geometry/surface/AutoMovieGeometryViewOutline";

/** Convert an origin's lengths, keeping an outline shared where coordinates share it. */
export function scaleOrigin(
  { x, y, z }: IAutoMovieViewParallelAxis.IOrigin,
  factor: number,
): IAutoMovieViewParallelAxis.IOrigin {
  const convert = (outline: typeof x): typeof x =>
    AutoMovieGeometryViewOutline.scale(outline, factor, factor);
  const across: typeof x = convert(x);
  const up: typeof x = y === x ? across : convert(y);
  return { x: across, y: up, z: z === x ? across : z === y ? up : convert(z) };
}
