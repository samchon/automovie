import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { PROP_DRESSES } from "../prop-detail/PROP_DRESSES";

/** A tripod's clamped legs on rubber feet, its cast hub and the lock of its column. */
export const CAMERA_STAND_DRESS: readonly IDetailForm.Row[] = [
  // The wide tube runs down from the hub to the lever lock round its mouth.
  [/^leg$/, turnedForm([
    [0, 0], [0.5, 0, 0.134], [0.87, 0, 0.5], [1, 0, 1], [1, 1, -2.6], [1.3, 1, -2.5], [1.36, 1, -2.3],
    [1.36, 1, -0.4], [1.28, 1, -0.1], [0.74, 1],
  ])],
  [/^legRod$/, ROUND_DRESSES.leg],
  [/^hub$/, turnedForm([[0.86, 0], [1, 0.12], [1, 0.7], [0.92, 0.88], [0.74, 1]])],
  [/^sleeve$/, ringForm([
    [1, 0], [1, 0.9], [1.5, 0.906], [1.7, 0.914], [1.7, 0.976], [1.5, 0.984], [1, 1], [0, 1], [0, 0],
  ])],
  [/^powerKnob$/, PROP_DRESSES.button],
];
