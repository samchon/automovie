import type { IDetailForm } from "./IDetailForm";
import { ribbedForm } from "./ribbedForm";

/** A knob or crown with so many ribs round it for the fingers and a plain, eased rim at each end. */
export function flutedKnob(
  ribs: number,
  floor: number = 0.92,
): IDetailForm.Dress {
  return ribbedForm(
    ribs,
    [
      [0, 0],
      [0.2, 1],
      [0.5, 1],
      [0.7, 0],
    ],
    [
      [0, 0.82, 0.82],
      [0.1, floor, floor],
      [0.18, floor, 1],
      [0.82, floor, 1],
      [0.9, floor, floor],
      [1, 0.82, 0.82],
    ],
  );
}
