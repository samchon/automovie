import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

const LEAST: number = powerOfTwo(-450);
const MOST: number = powerOfTwo(500);

export function polygonShortestEdge(
  polygon: readonly IAutoMovieVector2[],
): number {
  if (!polygon.length) return Infinity;
  const first: IAutoMovieVector2 = polygon[0]!;
  const firstX: number = first.x;
  const firstY: number = first.y;
  let x: number = firstX;
  let y: number = firstY;
  let squared: number = Infinity;
  let scaled: number = Infinity;
  for (let i: number = 1; i <= polygon.length; ++i) {
    const next: IAutoMovieVector2 | undefined = i < polygon.length ? polygon[i] : undefined;
    const nx: number = next === undefined ? firstX : next.x;
    const ny: number = next === undefined ? firstY : next.y;
    const dx: number = nx - x;
    const dy: number = ny - y;
    const span: number = Math.max(Math.abs(dx), Math.abs(dy));
    if (span === 0) return 0;
    // On hypotBinary64's unscaled interval the square root preserves order.
    if (span > LEAST && span < MOST) squared = Math.min(squared, dx * dx + dy * dy);
    else if (span < scaled) scaled = Math.min(scaled, hypotBinary64(dx, dy));
    x = nx;
    y = ny;
  }
  return Math.min(scaled, Math.sqrt(squared));
}
