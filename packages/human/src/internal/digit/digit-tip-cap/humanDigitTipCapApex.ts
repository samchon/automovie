import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The apex: the point the line's last tangent reaches at the digit's length.
 *
 * @param at The line's point at the cap's start, mm.
 * @param tangent The line's unit tangent there.
 * @param cap Arc length of the cap's start, mm.
 * @param length Arc length of the apex, mm.
 */
export function humanDigitTipCapApex(
  at: Readonly<AutoMovieVector3Tuple>,
  tangent: Readonly<AutoMovieVector3Tuple>,
  cap: number,
  length: number,
): AutoMovieVector3Tuple {
  const d: number = length - cap;
  return [
    at[0] + d * tangent[0],
    at[1] + d * tangent[1],
    at[2] + d * tangent[2],
  ];
}
