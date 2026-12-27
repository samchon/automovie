import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/** Repeat the first direction exactly so the two sides of the seam weld. */
export function circleDirections(
  segments: number,
): (readonly [number, number])[] {
  const directions: (readonly [number, number])[] = [];
  for (let s: number = 0; s < segments; ++s) {
    const theta: number = (s / segments) * Math.PI * 2;
    directions.push([cosBinary64(theta), sinBinary64(theta)]);
  }
  // Evaluating the sine of the binary64 approximation to a full turn
  // would leave the last column slightly apart from the first.
  directions.push(directions[0]!);
  return directions;
}
