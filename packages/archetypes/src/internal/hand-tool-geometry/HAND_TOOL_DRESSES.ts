import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ribbedForm } from "../detail-forms/ribbedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The visible forms of a screwdriver and a saw. */
export const HAND_TOOL_DRESSES = {
  // Six flutes in a domed grip, a neck for the fingers and a collar.
  screwdriver: [[/^handle$/, ribbedForm(6, [[0, 0.4], [0.12, 0], [0.24, 0.4], [0.36, 1], [0.64, 1], [0.88, 1]], [
    [0, 0.5, 0.5], [0.01, 0.74, 0.74], [0.04, 0.94, 0.94], [0.08, 0.98, 0.98], [0.14, 0.84, 1], [0.66, 0.84, 1],
    [0.72, 0.88, 0.88], [0.8, 0.66, 0.66], [0.86, 0.66, 0.66], [0.92, 0.82, 0.82], [0.97, 0.84, 0.84], [1, 0.6, 0.6],
  ])]],
  // A palm swell between two horns.
  saw: [[/^handle$/, turnedForm([
    [0.6, 0], [0.92, 0.02], [1.08, 0.07], [1.06, 0.12], [0.9, 0.22], [0.92, 0.34], [1, 0.5],
    [0.92, 0.66], [0.9, 0.78], [1.06, 0.88], [1.08, 0.93], [0.92, 0.98], [0.6, 1],
  ])]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
