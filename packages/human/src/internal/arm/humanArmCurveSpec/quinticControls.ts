import type { AutoMovieVector3Tuple, IAutoMovieHumanArmCurveSpec } from "@automovie/interface";

export function quinticControls(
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
