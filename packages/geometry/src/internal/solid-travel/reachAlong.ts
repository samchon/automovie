import { hypotBinary64 } from "../binary64/binary64Operations";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { farthestCorner } from "./farthestCorner";

/**
 * Tell how far a body reaches along a direction, both in its own axes, for each metre of the direction.
 * A ground goes on below, so along a direction that leads down it has no end.
 */
export function reachAlong(body: ISurfaceGapBody, x: number, y: number, z: number): number {
  if (body.floor !== null && y < 0) return Infinity;
  const core: ISeparationCore | undefined = body.cores?.[0];
  const around: number = body.spread + (core?.radius ?? 0);
  let most: number = farthestCorner(body, x, y, z);
  if (around > 0) most += around * hypotBinary64(x, y, z);
  if (!core?.disc) return most;
  const [u, v, w]: Float64Array = core.disc.axis;
  // The part across the axis is a product, since the root of a difference of squares loses half its digits.
  return most + core.disc.radius * hypotBinary64(y * w! - z * v!, z * u! - x * w!, x * v! - y * u!);
}
