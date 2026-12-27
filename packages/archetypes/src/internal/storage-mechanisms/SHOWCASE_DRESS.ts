import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES as JOINERY } from "../detail-forms/JOINERY_DRESSES";
import { carcass } from "../detail-forms/carcass";
import { slabForm } from "../detail-forms/slabForm";

/**
 * What each part of a glass case shows in high detail: a panelled base on a foot that stands
 * back, drawn posts with a groove for the glass in each face, and panes with ground edges.
 */
export const SHOWCASE_DRESS: readonly IDetailForm.Row[] = [
  [/^base$/, carcass(3)],
  [
    /^post-\d$/,
    slabForm(
      "y",
      [
        [1, -1],
        [1, -0.3],
        [0.7, -0.3],
        [0.7, 0.3],
        [1, 0.3],
        [1, 1],
        [0.3, 1],
        [0.3, 0.7],
        [-0.3, 0.7],
        [-0.3, 1],
        [-1, 1],
        [-1, 0.3],
        [-0.7, 0.3],
        [-0.7, -0.3],
        [-1, -0.3],
        [-1, -1],
        [-0.3, -1],
        [-0.3, -0.7],
        [0.3, -0.7],
        [0.3, -1],
      ],
      [
        [0, 1],
        [1, 1],
      ],
    ),
  ],
  [/^(top|front|end-(left|right)|shelf)$/, JOINERY.board],
];
