import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";

/* Include the seam's own represented angle at the end of the turn. */
export function circleDirections(
  segments: number,
): (readonly [number, number])[] {
  const directions: (readonly [number, number])[] = [];
  for (let s: number = 0; s <= segments; ++s) {
    const theta: number = (s / segments) * Math.PI * 2;
    directions.push([cosBinary64(theta), sinBinary64(theta)]);
  }
  return directions;
}
