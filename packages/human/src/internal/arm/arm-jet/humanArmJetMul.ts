import type { AutoMovieScalarJet2 } from "@automovie/interface";

/** Product: `(fg)'' = f''g + 2f'g' + fg''`. */
export function humanArmJetMul(
  a: AutoMovieScalarJet2,
  b: AutoMovieScalarJet2,
): AutoMovieScalarJet2 {
  return [
    a[0] * b[0],
    a[1] * b[0] + a[0] * b[1],
    a[2] * b[0] + 2 * a[1] * b[1] + a[0] * b[2],
  ];
}
