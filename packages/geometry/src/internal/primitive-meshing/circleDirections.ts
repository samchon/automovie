import { writeSineCosine } from "../binary64/binary64Operations";

/** Repeat the first direction exactly so the two sides of the seam weld. */
export function circleDirections(
  segments: number,
): (readonly [number, number])[] {
  const directions: (readonly [number, number])[] = new Array<readonly [number, number]>(
    segments + 1,
  );
  const trig: Float64Array = new Float64Array(2);
  for (let s: number = 0; s < segments; ++s) {
    const theta: number = (s / segments) * Math.PI * 2;
    writeSineCosine(theta, trig, 0);
    directions[s] = [trig[1]!, trig[0]!];
  }
  // Evaluating the sine of the binary64 approximation to a full turn
  // would leave the last column slightly apart from the first.
  directions[segments] = directions[0]!;
  return directions;
}
