import type {
  AutoMovieVector3Tuple,
  IAutoMovieBlendColumn,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";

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
  const chord: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(b, a);
  const a1: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    column.start.first,
    f,
  );
  const a2: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    column.start.second,
    f * f,
  );
  const b1: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    column.end.first,
    f,
  );
  const b2: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    column.end.second,
    f * f,
  );
  const controls: AutoMovieVector3Tuple[] = [
    a,
    AutoMovieCoreSolidVector.add(
      a,
      AutoMovieCoreSolidVector.scale(a1, 1 / 5),
    ),
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.add(
        a,
        AutoMovieCoreSolidVector.scale(a1, 2 / 5),
      ),
      AutoMovieCoreSolidVector.scale(a2, 1 / 20),
    ),
    AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.add(
        b,
        AutoMovieCoreSolidVector.scale(b1, -2 / 5),
      ),
      AutoMovieCoreSolidVector.scale(b2, 1 / 20),
    ),
    AutoMovieCoreSolidVector.add(
      b,
      AutoMovieCoreSolidVector.scale(b1, -1 / 5),
    ),
    b,
  ];
  const along: number[] = controls.map((p: AutoMovieVector3Tuple): number =>
    AutoMovieCoreSolidVector.dot(AutoMovieCoreSolidVector.sub(p, a), chord),
  );
  return along.every(
    (x: number, i: number): boolean => i === 0 || x >= along[i - 1]!,
  );
}
