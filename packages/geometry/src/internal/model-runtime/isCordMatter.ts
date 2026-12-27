import type { IAutoMovieModelLine } from "@automovie/interface";

/** Whether a line or a cord can be made of this matter: it resists no change with a negative force. */
export function isCordMatter(
  { stretch, bend, twist, damping }: IAutoMovieModelLine.IMatter,
): boolean {
  return (stretch === null ||
    stretch > 0) &&
    Math.min(bend, twist, damping) >= 0;
}
