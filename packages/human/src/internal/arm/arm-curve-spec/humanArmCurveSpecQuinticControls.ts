import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmCurveSpec,
} from "@automovie/interface";

/**
 * The six Bézier control points of the quintic Hermite span `a`..`b` in the
 * same parameter, exactly (human/curves.md "Preserve The Actual Parameter"):
 * with `h = b.q - a.q`, P1 = A + h A1 / 5, P2 = A + 2 h A1 / 5
 *
 * - H^2 A2 / 20, P3 = B - 2 h B1 / 5 + h^2 B2 / 20, P4 = B - h B1 / 5.
 */
export function humanArmCurveSpecQuinticControls(
  a: IAutoMovieHumanArmCurveSpec.IHermiteKnot,
  b: IAutoMovieHumanArmCurveSpec.IHermiteKnot,
): AutoMovieVector3Tuple[] {
  const h: number = b.q - a.q;
  if (h <= 0) throw new Error("A quintic Hermite span needs increasing q");
  function c(f: (k: number) => number): AutoMovieVector3Tuple {
    return [f(0), f(1), f(2)];
  }
  return [
    a.position,
    c((k: number): number => a.position[k]! + (h * a.first[k]!) / 5),
    c(
      (k: number): number =>
        a.position[k]! +
        (2 * h * a.first[k]!) / 5 +
        (h * h * a.second[k]!) / 20,
    ),
    c(
      (k: number): number =>
        b.position[k]! -
        (2 * h * b.first[k]!) / 5 +
        (h * h * b.second[k]!) / 20,
    ),
    c((k: number): number => b.position[k]! - (h * b.first[k]!) / 5),
    b.position,
  ];
}
