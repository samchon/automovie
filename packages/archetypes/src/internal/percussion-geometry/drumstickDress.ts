import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * The rounded butt, the hollow shoulder and the acorn bead of a drumstick.
 *
 * @param neckRatio The shoulder's narrow end over its wide one.
 */
export const drumstickDress = (
  neckRatio: number,
): readonly IDetailForm.Row[] => {
  /** How far the shoulder has come from the shaft, 0, to its narrow end, 1. */
  const taper = (share: number): IDetailForm.Length<never> =>
    difference<never>(1, scaled<never>(share, difference<never>(1, neckRatio)));
  return [
    [
      /^shaft$/,
      turnedForm([
        [0, 0],
        [0.5, 0, 0.06],
        [0.8, 0, 0.22],
        [0.95, 0, 0.5],
        [1, 0, 0.85],
        [1, 1],
      ]),
    ],
    [
      /^neck$/,
      turnedForm([
        [1, 0],
        [taper(0.06), 0.15],
        [taper(0.25), 0.35],
        [taper(0.55), 0.6],
        [taper(0.85), 0.85],
        [neckRatio, 1],
      ]),
    ],
    [
      /^bead$/,
      turnedForm([
        [0, 0],
        [0.5, 0.05],
        [0.8, 0.17],
        [0.96, 0.34],
        [1, 0.5],
        [0.93, 0.66],
        [0.76, 0.82],
        [0.5, 0.93],
        [0.24, 0.985],
        [0, 1],
      ]),
    ],
  ];
};
