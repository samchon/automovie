import type { IDetailForm } from "../detail-forms/IDetailForm";
import { workedEdge } from "../detail-forms/workedEdge";

/** The polished edges of a buckle's frame and of its keeper. */
export const BELT_DRESS: readonly IDetailForm.Row[] = [
  [
    /^(buckle|keeper)$/,
    workedEdge("x", [
      [0, 0.0125],
      [0.12, 0.004],
      [0.3, 0],
      [0.7, 0],
      [0.88, 0.004],
      [1, 0.0125],
    ]),
  ],
];
