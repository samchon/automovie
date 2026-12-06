import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Arc length of the loop's front as it falls about the side-to-side axis
 * through the nape.
 * Parameter front: The front point in the loop's frame.
 * Parameter wear: The fixed nape point in the loop's frame.
 * Returns: Metres travelled by the front at a fall angle in degrees.
 */
export function prepareFallArc(
  front: IAutoMovieVector3,
  wear: IAutoMovieVector3,
): (degrees: number) => number {
  const radius: number = Math.hypot(front.y - wear.y, front.z - wear.z);
  return (degrees: number): number => (radius * degrees * Math.PI) / 180;
}
