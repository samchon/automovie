import type { IAutoMovieVector2 } from "@automovie/interface";

/** The corners of the rectangle about a ring, and whether the ring is that rectangle. */
export function faceRectangle(
  ring: readonly IAutoMovieVector2[],
): { left: number; right: number; bottom: number; top: number; exact: boolean } {
  const xs: number[] = ring.map(({ x }) => x);
  const ys: number[] = ring.map(({ y }) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
  const exact: boolean = ring.length === 4 && ring.every(({ x, y }, i) => {
    const next: IAutoMovieVector2 = ring[(i + 1) % 4]!;
    return (x === left || x === right) && (y === bottom || y === top) &&
      (x === next.x) !== (y === next.y);
  });
  return { left, right, bottom, top, exact };
}
