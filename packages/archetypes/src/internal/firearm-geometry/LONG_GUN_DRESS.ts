import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { grooves } from "../detail-forms/grooves";
import { ringForm } from "../detail-forms/ringForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";
import { LOCK_DRESS } from "./LOCK_DRESS";

/** The visible parts of a long gun that a dress fills whole. Design choices. */
export const LONG_GUN_DRESS: readonly IDetailForm.Row[] = [
  [/^receiver$/, workedEdge("x", [[0, 0.02], [0.005, 0], [0.995, 0], [1, 0.02]])],
  [/^receiver$/, roundedBox(0.1)],
  // A handguard or a pump whose rings the hand holds.
  [/^fore-end$/, ringForm([
    [0.6, 0], [1, 0, 0.3], ...grooves(0.14, 0.86, 9, 0.85), [1, 1, -0.3], [0.6, 1], [0, 1], [0, 0],
  ])],
  // One that lies round the barrel and the ramrod.
  [/^fore-end$/, workedEdge("x", [[0, 0.04], [0.02, 0], [0.98, 0], [1, 0.04]])],
  [/^grip$/, turnedForm([[0, 0], [0.94, 0], [0.88, 0.22], [0.94, 0.5], [0.9, 0.78], [1, 0.94], [0.94, 1], [0, 1]])],
  // The knob at the end of the handle that the hand lifts.
  [/^bolt-handle$/, turnedForm([
    [0, 0], [0.62, 0], [0.55, 1, -3], [0.8, 1, -2.4], [1, 1, -1.6], [1, 1, -0.9], [0.75, 1, -0.2], [0.5, 1], [0, 1],
  ])],
  [/^(bolt|breech-block|lever)$/, ROUND_DRESSES.bar],
  ...LOCK_DRESS,
];
