import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Length of a control below which binary32 rounding of unit quaternions decides the direction. */
const ROUNDING: number = 2 / 0x800000;

/**
 * Tell whether a cubic curve of quaternions stays away from zero, where its
 * normalized value has no direction. The four Bezier controls are halved until
 * all of one piece lie on one side of the origin, or are as short as rounding.
 */
export function turnKeepsDirection(
  controls: readonly (readonly number[])[],
): boolean {
  const middle = (a: readonly number[], b: readonly number[]): number[] => a.map(
    (x, k): number => (x + b[k]!) / 2,
  );
  const stack: (readonly (readonly number[])[])[] = [controls];
  for (let piece = stack.pop(); piece; piece = stack.pop()) {
    const [a, b, c, d] = piece as [number[], number[], number[], number[]];
    const side: number[] = a.map((x, k): number => x + b[k]! + c[k]! + d[k]!);
    if (
      piece.every((point): boolean => point.reduce((sum, x, k): number => sum + x * side[k]!, 0) > 0)
    )
      continue;
    if (
      piece.every(
        (point): boolean =>
          AutoMovieGeometryMath.hypot(
            point[0]!,
            point[1]!,
            point[2],
            point[3],
          ) <= ROUNDING,
      )
    )
      return false;
    const ab: number[] = middle(a, b);
    const bc: number[] = middle(b, c);
    const cd: number[] = middle(c, d);
    const abc: number[] = middle(ab, bc);
    const bcd: number[] = middle(bc, cd);
    const half: number[] = middle(abc, bcd);
    stack.push([a, ab, abc, half], [half, bcd, cd, d]);
  }
  return true;
}
