import type { IDetailForm } from "../detail-forms/IDetailForm";
import { block } from "../detail-forms/block";
import { bodies } from "../detail-forms/bodies";
import { slab } from "../detail-forms/slab";

/** The reading surface of a lectern: a board with a ledge along its lower edge for the papers. */
export const LECTERN_DRESS: readonly IDetailForm.Row[] = [
  [
    /^surface$/,
    bodies(
      slab("y", [
        [-0.5, 0.15],
        [-0.35, 0],
        [0.35, 0],
        [0.5, 0.15],
      ]),
      block(
        [
          [-0.46, 0.46],
          [0.4, [0.5, 0.6]],
          [
            [0.5, -0.8],
            [0.5, -0.15],
          ],
        ],
        "y",
      ),
    ),
  ],
];
