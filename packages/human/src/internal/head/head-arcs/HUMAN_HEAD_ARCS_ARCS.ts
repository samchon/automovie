import type {
  IAutoMovieAffineCoefficients,
  IAutoMovieHumanHeadArcs,
} from "@automovie/interface";

/**
 * Each arc's line, women and men: the vault's on the head circumference
 * (coronal R2 0.35 and 0.32, crinion 0.38 and 0.42, minimum frontal 0.42 and
 * 0.46), the face's on the bizygomatic breadth (subnasale 0.37 and 0.40,
 * menton 0.29 and 0.31, submandibular 0.26 and 0.26).
 */
export const HUMAN_HEAD_ARCS_ARCS: Readonly<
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
