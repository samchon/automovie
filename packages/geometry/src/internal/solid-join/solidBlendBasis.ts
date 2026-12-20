import { quinticHermiteBasis } from "../interpolation/interpolation/quinticHermiteBasis";

/** The quintic Hermite weights at `t` with their first two derivatives. */
export function solidBlendBasis(t: number): number[][] {
  return [
    quinticHermiteBasis(t, 0),
    quinticHermiteBasis(t, 1),
    quinticHermiteBasis(t, 2),
  ];
}
