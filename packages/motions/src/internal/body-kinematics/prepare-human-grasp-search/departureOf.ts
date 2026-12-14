import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { radial } from "./radial";

/**
 * The elbow's turn from the key's hint about the shoulder-to-wrist line,
 * degrees; 0 when either side is degenerate.
 */
export function departureOf(
  shoulder: IAutoMovieVector3,
  elbow: IAutoMovieVector3,
  wrist: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): number {
  const line: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    wrist,
    shoulder,
  );
  const span: number = AutoMovieCoreVector3.dot(line, line);
  const shownSide: IAutoMovieVector3 = radial(
    AutoMovieCoreVector3.subtract(elbow, shoulder),
    line,
    span,
  );
  const hintSide: IAutoMovieVector3 = radial(
    AutoMovieCoreVector3.subtract(bend, shoulder),
    line,
    span,
  );
  const sides: number =
    AutoMovieCoreVector3.length(shownSide) *
    AutoMovieCoreVector3.length(hintSide);
  return sides > 1e-12
    ? (Math.acos(
        Math.max(
          -1,
          Math.min(1, AutoMovieCoreVector3.dot(shownSide, hintSide) / sides),
        ),
      ) *
        180) /
        Math.PI
    : 0;
}
