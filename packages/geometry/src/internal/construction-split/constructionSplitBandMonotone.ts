import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieBlendColumn } from "../../geometry/solid/IAutoMovieBlendColumn";

/**
 * Whether a column with ribbons scaled by `f` advances along its chord.
 *
 * First ribbons scale by `f` and second by `f^2`. The quintic Hermite's six
 * Bezier controls (curves.md, Preserve the Actual Parameter, `h = 1`) must
 * project on the chord without decreasing; by variation diminishing the
 * column then cannot fold back (curves.md, Diagnose the Controls).
 */
export function constructionSplitBandMonotone(
  column: IAutoMovieBlendColumn,
  f: number,
): boolean {
  const a: AutoMovieVector3Tuple = column.start.point;
  const b: AutoMovieVector3Tuple = column.end.point;
  const chord: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(b, a);
  const a1: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    column.start.first,
    f,
  );
  const a2: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    column.start.second,
    f * f,
  );
  const b1: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    column.end.first,
    f,
  );
  const b2: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    column.end.second,
    f * f,
  );
  const controls: AutoMovieVector3Tuple[] = [
    a,
    AutoMovieGeometrySolidVector.add(
      a,
      AutoMovieGeometrySolidVector.scale(a1, 1 / 5),
    ),
    AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.add(
        a,
        AutoMovieGeometrySolidVector.scale(a1, 2 / 5),
      ),
      AutoMovieGeometrySolidVector.scale(a2, 1 / 20),
    ),
    AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.add(
        b,
        AutoMovieGeometrySolidVector.scale(b1, -2 / 5),
      ),
      AutoMovieGeometrySolidVector.scale(b2, 1 / 20),
    ),
    AutoMovieGeometrySolidVector.add(
      b,
      AutoMovieGeometrySolidVector.scale(b1, -1 / 5),
    ),
    b,
  ];
  const along: number[] = controls.map((p: AutoMovieVector3Tuple): number =>
    AutoMovieGeometrySolidVector.dot(
      AutoMovieGeometrySolidVector.sub(p, a),
      chord,
    ),
  );
  return along.every(
    (x: number, i: number): boolean => i === 0 || x >= along[i - 1]!,
  );
}
