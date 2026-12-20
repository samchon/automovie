import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmCurveSpec,
} from "@automovie/interface";

import { humanArmCurveSpecQuinticControls } from "./humanArmCurveSpecQuinticControls";

/**
 * Point of a quintic Hermite chain at parameter `q` (clamped to the knot
 * range), from its Bézier form.
 */
export function humanArmCurveSpecQuinticPoint(
  curve: IAutoMovieHumanArmCurveSpec.IQuinticHermite,
  q: number,
): AutoMovieVector3Tuple {
  const k: IAutoMovieHumanArmCurveSpec.IHermiteKnot[] = curve.knots;
  if (k.length < 2) throw new Error("A quintic Hermite chain needs two knots");
  let i: number = 0;
  while (i < k.length - 2 && q > k[i + 1]!.q) ++i;
  const p: AutoMovieVector3Tuple[] = humanArmCurveSpecQuinticControls(
    k[i]!,
    k[i + 1]!,
  );
  const t: number = Math.min(
    1,
    Math.max(0, (q - k[i]!.q) / (k[i + 1]!.q - k[i]!.q)),
  );
  const w: number[] = [0, 1, 2, 3, 4, 5].map(
    (j: number): number =>
      BINOMIAL5[j]! * AutoMovieGeometryMath.pow(1 - t, 5 - j) * AutoMovieGeometryMath.pow(t, j),
  );
  return [0, 1, 2].map((c: number): number =>
    p.reduce(
      (s: number, x: AutoMovieVector3Tuple, j: number): number =>
        s + w[j]! * x[c]!,
      0,
    ),
  ) as AutoMovieVector3Tuple;
}

/**
 * Binomial coefficients C(5, j).
 */
const BINOMIAL5: number[] = [1, 5, 10, 10, 5, 1];
