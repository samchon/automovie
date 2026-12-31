import { ringForm } from "../detail-forms/ringForm";

/** Two flat turns of spring wire that lie on each other. */
export const SPLIT_RING = ringForm(
  [
    [0.14, 0],
    [0.86, 0],
    [1, 0.08],
    [1, 0.42],
    [0.86, 0.49],
    [0.86, 0.51],
    [1, 0.58],
    [1, 0.92],
    [0.86, 1],
    [0.14, 1],
    [0, 0.92],
    [0, 0.58],
    [0.14, 0.51],
    [0.14, 0.49],
    [0, 0.42],
    [0, 0.08],
  ],
  "square",
);
