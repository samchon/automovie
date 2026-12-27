import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/**
 * What a snorkel shows: the keeper and the splash guard round its barrel, the lip flange of
 * its mouthpiece and the domed purge under its chamber.
 */
export const SNORKEL_DRESS: readonly IDetailForm.Row[] = [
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
