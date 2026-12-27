import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";

/** What a forearm crutch shows on its foot and its handle. */
export const CRUTCH_DRESS: readonly IDetailForm.Row[] = [
  // A rubber foot with a tread rim that narrows to the shaft.
  [/^tip$/, turnedForm([[0.9, 0], [1, 0, 0.08], [1, 0.16], [0.84, 0.4], [0.74, 0.76], [0.74, 0.94], [0.66, 1]])],
  // The lower leg that slides in the upper tube under its collar.
  [/^shaft$/, turnedForm([
    [0.84, 0], [0.84, 0.3], [1.12, 0.3], [1.2, 0.302], [1.2, 0.33], [1.12, 0.332], [1, 0.332], [1, 1],
  ])],
  [/^handle$/, ROUND_DRESSES.contouredGrip],
];
