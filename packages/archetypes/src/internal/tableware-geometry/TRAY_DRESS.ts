import type { IDetailForm } from "../detail-forms/IDetailForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";

/** A moulded tray or basket: rounded rims and corners, and a boss at both ends of each post. */
export const TRAY_DRESS: readonly IDetailForm.Row[] = [
  [/^floor$/, roundedBox(0.3)],
  [/^wall/, roundedBox(0.4)],
  [
    /Post$/,
    turnedForm([
      [0.8, 0],
      [1, 0, 0.2],
      [1, 0, 2.6],
      [0.8, 0, 3],
      [0.8, 1, -2.4],
      [1, 1, -2],
      [1, 1, -0.2],
      [0.8, 1],
    ]),
  ],
];
