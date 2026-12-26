import type { IDetailForm } from "../detail-forms/IDetailForm";
import { flutedKnob } from "../detail-forms/flutedKnob";
import { turnedForm } from "../detail-forms/turnedForm";

/** The screwed pivot and the knurled thumb stud of a folding knife. */
export const FOLDING_KNIFE_DRESS: readonly IDetailForm.Row[] = [
  // Each scale shows a head with a socket.
  [/^pin$/, turnedForm([
    [0, 0.08], [0.5, 0.08], [0.5, 0], [0.86, 0], [1, 0.03], [1, 0.97], [0.86, 1], [0.5, 1], [0.5, 0.92], [0, 0.92],
  ])],
  [/^stud$/, flutedKnob(10, 0.86)],
];
