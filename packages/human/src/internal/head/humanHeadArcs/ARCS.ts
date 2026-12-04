import type { IAutoMovieAffineCoefficients, IAutoMovieHumanHeadArcs } from "@automovie/interface";

export const ARCS: Readonly<
  Record<
    keyof IAutoMovieHumanHeadArcs.IArcs,
    readonly [IAutoMovieAffineCoefficients, IAutoMovieAffineCoefficients]
  >
> = {
  coronal: [
    { a: 49.88, b: 0.5246 },
    { a: 82.07, b: 0.4778 },
  ],
  crinion: [
    { a: 61.23, b: 0.4509 },
    { a: 47.15, b: 0.4919 },
  ],
  minimumFrontal: [
    { a: 48.52, b: 0.4382 },
    { a: 36.42, b: 0.472 },
  ],
  subnasale: [
    { a: 91.29, b: 1.4083 },
    { a: 115.09, b: 1.2595 },
  ],
  menton: [
    { a: 116.97, b: 1.4163 },
    { a: 139.84, b: 1.3239 },
  ],
  submandibular: [
    { a: 107.8, b: 1.281 },
    { a: 117.68, b: 1.3281 },
  ],
};
