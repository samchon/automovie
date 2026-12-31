import { ringForm } from "../detail-forms/ringForm";

/** The flat housing of a ring light, its diffuser sunk behind two lips on the side toward `+Y`. */
export const RING_LIGHT = ringForm(
  [
    [0.18, 0],
    [0.82, 0],
    [0.95, 0.06],
    [1, 0.2],
    [1, 0.8],
    [0.95, 0.94],
    [0.86, 1],
    [0.8, 1],
    [0.78, 0.9],
    [0.22, 0.9],
    [0.2, 1],
    [0.14, 1],
    [0.05, 0.94],
    [0, 0.8],
    [0, 0.2],
    [0.05, 0.06],
  ],
  "square",
);
