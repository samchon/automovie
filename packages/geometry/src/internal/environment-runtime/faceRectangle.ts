import type { IAutoMovieVector2 } from "@automovie/interface";

/** The corners of the rectangle about a ring, and whether the ring is that rectangle. */
export function faceRectangle(
  ring: readonly IAutoMovieVector2[],
): { left: number; right: number; bottom: number; top: number; exact: boolean } {
  let left: number = Infinity;
  let right: number = -Infinity;
  let bottom: number = Infinity;
  let top: number = -Infinity;
  for (const { x, y } of ring) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    bottom = Math.min(bottom, y);
    top = Math.max(top, y);
  }
  const exact: boolean = ring.length === 4 && ring.every(({ x, y }, i) => {
    const next: IAutoMovieVector2 = ring[(i + 1) % 4]!;
    return (x === left || x === right) && (y === bottom || y === top) &&
      (x === next.x) !== (y === next.y);
  });
  return { left, right, bottom, top, exact };
}
