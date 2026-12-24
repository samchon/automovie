import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Radians that a camera which aims turns at most over a span.
 *
 * The direction turns by at most the ways of both ends over their least
 * distance. The rest of the rotation can turn faster than the direction. With an
 * up guide it does so by the inverse sine of the angle between direction and
 * guide. On the shortest arc from a resting direction it does so by the inverse
 * cosine of half the angle between both.
 *
 * @param origin Place of the camera's origin at one second of the span.
 * @param target Place of the target at the same second.
 * @param way Metres that origin and target travel together over the span.
 * @param guide What fixes the roll: the up guide, or the resting direction in the
 *   world that is turned onto the target. The latter must not move in the span.
 * @returns Infinity when no bound exists over this span, so that a shorter one is
 *   needed.
 */
export function aimTurn(
  origin: IAutoMovieVector3,
  target: IAutoMovieVector3,
  way: number,
  guide: { readonly type: "up" | "rest"; readonly direction: IAutoMovieVector3 },
): number {
  if (way === 0) return 0;
  const line: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    target,
    origin,
  );
  const distance: number = AutoMovieGeometryVector3.length(line) - way;
  if (distance <= 0) return Infinity;
  const turn: number = way / distance;
  const angle: number = Math.atan2(
    AutoMovieGeometryVector3.length(
      AutoMovieGeometryVector3.cross(line, guide.direction),
    ),
    AutoMovieGeometryVector3.dot(line, guide.direction),
  );
  if (guide.type === "up") {
    const nearest: number = Math.min(angle, Math.PI - angle) - turn;
    return nearest > 0 ? turn / Math.sin(nearest) : Infinity;
  }
  return angle + turn < Math.PI
    ? turn / Math.cos((angle + turn) / 2)
    : Infinity;
}
