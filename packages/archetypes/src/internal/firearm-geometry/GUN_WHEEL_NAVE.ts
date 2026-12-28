import type { IDetailForm } from "../detail-forms/IDetailForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** Half a turned nave from its middle out, under two iron bands and with the end of the axle in it. */
export const GUN_WHEEL_NAVE: IDetailForm.Row = [
  /^nave-/,
  turnedForm([
    [0, 0],
    [1, 0],
    [1, 0.34],
    [0.94, 0.36],
    [0.94, 0.42],
    [0.99, 0.44],
    [0.97, 0.56],
    [0.86, 0.6],
    [0.76, 0.84],
    [0.82, 0.85],
    [0.82, 0.96],
    [0.76, 0.97],
    [0.72, 1],
    [0.34, 1],
    [0.32, 0.94],
    [0, 0.94],
  ]),
];
