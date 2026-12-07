import { AutoMovieEngineVector3 } from "@automovie/engine";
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
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    wrist,
    shoulder,
  );
  const span: number = AutoMovieEngineVector3.dot(line, line);
  const shownSide: IAutoMovieVector3 = radial(
    AutoMovieEngineVector3.subtract(elbow, shoulder),
    line,
    span,
  );
  const hintSide: IAutoMovieVector3 = radial(
    AutoMovieEngineVector3.subtract(bend, shoulder),
    line,
    span,
  );
  const sides: number =
    AutoMovieEngineVector3.length(shownSide) *
    AutoMovieEngineVector3.length(hintSide);
  return sides > 1e-12
    ? (Math.acos(
        Math.max(
          -1,
          Math.min(1, AutoMovieEngineVector3.dot(shownSide, hintSide) / sides),
        ),
      ) *
        180) /
        Math.PI
    : 0;
}
