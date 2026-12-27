import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedRound } from "../detail-forms/easedRound";
import { piecedForm } from "../detail-forms/piecedForm";
import { ringForm } from "../detail-forms/ringForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** What a hose line shows on its fittings: a coupling with rocker lugs and a round bail bar. */
export const HOSE_LINE_DRESS: readonly IDetailForm.Row[] = [
  [
    /^lead$/,
    piecedForm(
      {
        dress: ringForm([
          [0.7, 0],
          [1, 0.06],
          [1, 0.32],
          [0.8, 0.38],
          [0.8, 0.62],
          [1, 0.68],
          [1, 0.94],
          [0.7, 1],
          [0, 1],
          [0, 0],
        ]),
        size: [1, 1, 1],
      },
      {
        dress: easedRound(0.4),
        size: [0.14, 0.7, 0.14],
        at: [0.5, 0, 0],
        round: [4],
      },
    ),
  ],
  [/^bailBar$/, PROP_DRESSES.rodX],
];
