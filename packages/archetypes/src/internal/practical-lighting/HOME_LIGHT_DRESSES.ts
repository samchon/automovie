import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** What shows on the lights of a room. Design choices. */
export const HOME_LIGHT_DRESSES = {
  /** Wax that melted to a pool round the wick within a soft rim. */
  candle: [
    [/^shaft$/, turnedForm([
      [0.94, 0], [1, 0, 0.06], [1, 1, -0.2], [0.97, 1, -0.06], [0.9, 1], [0.8, 1, -0.05], [0.66, 1, -0.14],
      [0.36, 1, -0.16], [0.2, 1, -0.1], [0.14, 1], [0, 1],
    ])],
  ],

  /** A rolled rim round the mouth of the shade and the sleeve that holds its cord. */
  pendant: [
    [/^shade$/, ringForm([
      [0.5, 0], [1.2, 0, 0.15], [1.5, 0, 0.7], [1.2, 0, 1.25], [1, 0, 1.6], [1, 1, -0.8], [0.8, 1, -0.2], [0.5, 1],
      [0, 1], [0, 0, 0.4],
    ])],
    // From the ceiling down to the lid.
    [/^cord$/, turnedForm([
      [1, 0], [1, 1, -14], [2.4, 1, -13], [3.4, 1, -9], [3.6, 1, -5], [5, 1, -4.6], [5.4, 1, -4], [5.4, 1, -0.4], [5, 1],
    ])],
  ],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
