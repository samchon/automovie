import type { IDetailForm } from "../detail-forms/IDetailForm";
import { grooves } from "../detail-forms/grooves";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A claw clip's coiled spring and the rounded, pierced wings that the fingers squeeze. */
export const HAIR_CLIP_DRESS: readonly IDetailForm.Row[] = [
  [
    /^barrel$/,
    turnedForm([
      [0.7, 0],
      [1, 0.02],
      [1, 0.06],
      ...grooves(0.08, 0.92, 12, 0.82),
      [1, 0.94],
      [1, 0.98],
      [0.7, 1],
    ]),
  ],
  [
    /^wing(Left|Right)$/,
    slabForm(
      "y",
      [
        [-0.94, -0.92],
        [-0.7, -1],
        [0.62, -0.88],
        [0.88, -0.7],
        [1, -0.4],
        [1, 0.4],
        [0.88, 0.7],
        [0.62, 0.88],
        [-0.7, 1],
        [-0.94, 0.92],
      ],
      [
        [0, 0.96],
        [0.25, 1],
        [0.75, 1],
        [1, 0.96],
      ],
      [-0.5, 0, 0.5].map((v) => [
        [-0.5, v - 0.09],
        [0.4, v - 0.09],
        [0.52, v],
        [0.4, v + 0.09],
        [-0.5, v + 0.09],
        [-0.62, v],
      ]),
    ),
  ],
];
