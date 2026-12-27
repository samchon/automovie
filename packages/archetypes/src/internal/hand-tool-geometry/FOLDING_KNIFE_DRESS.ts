import type { IDetailForm } from "../detail-forms/IDetailForm";
import { flutedKnob } from "../detail-forms/flutedKnob";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The rounded scales, the screwed pivot and the knurled thumb stud of a folding knife. */
export const FOLDING_KNIFE_DRESS: readonly IDetailForm.Row[] = [
  // Each scale is round toward the hand, and the left one shows its lower end.
  [/^scaleLeft$/, workedEdge("z", [[0, 0.375], [0.12, 0.175], [0.35, 0.0375], [0.6, 0], [1, 0]], 0.25)],
  [/^scaleRight$/, workedEdge("z", [[0, 0], [0.4, 0], [0.65, 0.0375], [0.88, 0.175], [1, 0.375]], 0.25)],
  // Each scale shows a head with a socket.
  [/^pin$/, turnedForm([
    [0, 0.08], [0.5, 0.08], [0.5, 0], [0.86, 0], [1, 0.03], [1, 0.97], [0.86, 1], [0.5, 1], [0.5, 0.92], [0, 0.92],
  ])],
  [/^stud$/, flutedKnob(10, 0.86)],
];
