import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { plateForm } from "../detail-forms/plateForm";

/** A slot along the footboard between two shares of its length, beside its middle line. */
const slot = (from: number, to: number, aside: number): IDetailForm.Cut => [
  [from, difference<never>(aside, 0.07)],
  [to, difference<never>(aside, 0.07)],
  [sum<never>(to, 0.03), aside],
  [to, sum<never>(aside, 0.07)],
  [from, sum<never>(aside, 0.07)],
  [difference<never>(from, 0.03), aside],
];

/** A footboard with its slots, its hinge at the heel and its stop at the toe. */
const FOOTBOARD: IDetailForm.Dress = piecedForm(
  {
    dress: plateForm(
      "y",
      [
        [-1, -0.72],
        [0.7, -1],
        [0.94, -0.9],
        [1, -0.6],
        [1, 0.6],
        [0.94, 0.9],
        [0.7, 1],
        [-1, 0.72],
      ],
      [-0.6, 0, 0.6].flatMap((aside) => [
        slot(-0.6, -0.1, aside),
        slot(0.1, 0.6, aside),
      ]),
      { inset: 0.02, run: 0.25 },
    ),
    size: [1, 0.6, 1],
    at: [0, 0.2, 0],
  },
  { dress: easedForm(0.2), size: [0.7, 0.4, 0.06], at: [0, -0.3, -0.45] },
  { dress: easedForm(0.2), size: [0.5, 0.4, 0.06], at: [0, -0.3, 0.45] },
);

/** The footboards of a kit's two pedals. */
export const FOOTBOARD_DRAWINGS = [
  { part: "kickPedalPlate", form: FOOTBOARD },
  { part: "hiHatPedalPlate", form: FOOTBOARD },
] as const;
