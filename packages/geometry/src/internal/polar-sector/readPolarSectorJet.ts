import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";


/**
 * Read one sector's radius jet at share `xi` of its width: the quintic Hermite
 * of both guides' jets plus the fullness times `64 xi^3 (1 - xi)^3`.
 *
 * The quintic Hermite basis and bump are written out by Horner's rule, so a
 * call allocates only its result.
 */
export function readPolarSectorJet(
  a: IAutoMoviePolarSector.IGuide,
  b: IAutoMoviePolarSector.IGuide,
  width: number,
  full: number,
  xi: number,
): IAutoMoviePolarSector.Jet {
  const D: number = width;
  const x: number = xi;
  const x2: number = x * x;

  // Values, first and second derivatives in xi of the six basis functions.
  const h0: number = 1 + x2 * x * (-10 + x * (15 - 6 * x));
  const h0d: number = x2 * (-30 + x * (60 - 30 * x));
  const h0dd: number = x * (-60 + x * (180 - 120 * x));
  const h1: number = x + x2 * x * (-6 + x * (8 - 3 * x));
  const h1d: number = 1 + x2 * (-18 + x * (32 - 15 * x));
  const h1dd: number = x * (-36 + x * (96 - 60 * x));
  const h2: number = x2 * (0.5 + x * (-1.5 + x * (1.5 - 0.5 * x)));
  const h2d: number = x * (1 + x * (-4.5 + x * (6 - 2.5 * x)));
  const h2dd: number = 1 + x * (-9 + x * (18 - 10 * x));
  const h3: number = 1 - h0;
  const h3d: number = -h0d;
  const h3dd: number = -h0dd;
  const h4: number = x2 * x * (-4 + x * (7 - 3 * x));
  const h4d: number = x2 * (-12 + x * (28 - 15 * x));
  const h4dd: number = x * (-24 + x * (84 - 60 * x));
  const h5: number = x2 * x * (0.5 + x * (-1 + 0.5 * x));
  const h5d: number = x2 * (1.5 + x * (-4 + 2.5 * x));
  const h5dd: number = x * (3 + x * (-12 + 10 * x));

  // The bump 64 xi^3 (1 - xi)^3 and its derivatives.
  const s: number = 1 - x;
  const bump: number = 64 * x2 * x * s * s * s;
  const bumpd: number = 192 * x2 * s * s * (1 - 2 * x);
  const bumpdd: number = 384 * x * s * (1 - 5 * x + 5 * x2);

  // The guides' jets scaled to the unit share.
  const v0: number = a.value;
  const v1: number = D * a.slope;
  const v2: number = D * D * a.curvature;
  const v3: number = b.value;
  const v4: number = D * b.slope;
  const v5: number = D * D * b.curvature;
  return [
    h0 * v0 + h1 * v1 + h2 * v2 + h3 * v3 + h4 * v4 + h5 * v5 + full * bump,
    (h0d * v0 +
      h1d * v1 +
      h2d * v2 +
      h3d * v3 +
      h4d * v4 +
      h5d * v5 +
      full * bumpd) /
      D,
    (h0dd * v0 +
      h1dd * v1 +
      h2dd * v2 +
      h3dd * v3 +
      h4dd * v4 +
      h5dd * v5 +
      full * bumpdd) /
      (D * D),
  ];
}
