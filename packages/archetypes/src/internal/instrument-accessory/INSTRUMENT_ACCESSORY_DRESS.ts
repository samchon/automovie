import type { IDetailForm } from "../detail-forms/IDetailForm";
import { easedForm } from "../detail-forms/easedForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { workedEdge } from "../detail-forms/workedEdge";

const BAR: IDetailForm.Dress = easedForm(0.18);

/** What high detail shows of a plectrum and of a strap. */
export const INSTRUMENT_ACCESSORY_DRESS: readonly IDetailForm.Row[] = [
  // Round corners, thinned toward the edge on both faces.
  [/^plate$/, workedEdge("x", [[0, 0.0144], [0.18, 0.004], [0.4, 0], [0.6, 0], [0.82, 0.004], [1, 0.0144]], 0.12)],
  // A slide with three bars that the cord is threaded over.
  [/^adjuster$/, piecedForm(
    { dress: BAR, size: [0.18, 1, 1], at: [-0.41, 0, 0] },
    { dress: BAR, size: [0.18, 1, 1], at: [0.41, 0, 0] },
    ...[-0.41, 0, 0.41].map((up): IDetailForm.IPiece => ({ dress: BAR, size: [0.8, 0.18, 0.8], at: [0, up, 0] })),
  )],
];
