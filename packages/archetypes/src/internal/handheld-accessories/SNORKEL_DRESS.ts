import { quotient } from "../authored-measures/quotient";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

const ENDS: readonly IDetailForm.Row[] = [
  [
    /^mouthpiece$/,
    ringForm([
      [0.8, 0],
      [1.2, 0.03],
      [1.2, 0.18],
      [4.2, 0.21],
      [4.6, 0.25],
      [4.2, 0.29],
      [1.2, 0.33],
      [1, 0.5],
      [1, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  [
    /^drain$/,
    turnedForm([
      [0.4, 0],
      [0.7, 0.12],
      [0.9, 0.4],
      [1, 0.7],
      [1, 1],
    ]),
  ],
];

/** The keeper and splash guard are separate bands on the assembled barrel. */
const ASSEMBLY: readonly IDetailForm.Row[] = [
  [
    /^(coupling|keeper)$/,
    ringForm([[0, 0], [1, 0.12], [1, 0.88], [0, 1]]),
  ],
  [
    /^guard$/,
    ringForm([
      [0, 0], [1, quotient<never>(1, 6)], [1, quotient<never>(5, 6)],
      [quotient<never>(2, 7), 1], [0, 1],
    ]),
  ],
  ...ENDS,
];

/** The one-piece barrel has the same three bands on its own wall. */
const BARREL: readonly IDetailForm.Row[] = [
  [
    /^barrel$/,
    ringForm([
      [1, 0],
      [2.2, 0.01],
      [2.2, 0.07],
      [1, 0.08],
      [1, 0.42],
      [1.9, 0.425],
      [1.9, 0.47],
      [1, 0.475],
      [1, 0.88],
      [2.4, 0.9],
      [2.4, 0.98],
      [1.4, 1],
      [0, 1],
      [0, 0],
    ]),
  ],
  ...ENDS,
];

/** Shared end fittings with the profile appropriate to each barrel construction. */
export const SNORKEL_DRESS = { assembly: ASSEMBLY, barrel: BARREL } as const;
