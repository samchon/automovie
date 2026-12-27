import type { IDetailForm } from "../detail-forms/IDetailForm";
import { carvedForm } from "../detail-forms/carvedForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A flat broad end, full where the fingers hold it, and a waist before the working end. */
const STEEL: IDetailForm.Dress = carvedForm("y", [
  [0, 0.28, 0.6],
  [0.015, 0.4, 0.84],
  [0.05, 0.46, 1],
  [0.2, 0.6, 0.98],
  [0.45, 0.95, 0.86],
  [0.62, 1, 0.8],
  [0.8, 0.96, 0.7],
  [0.93, 0.8, 0.56],
  [1, 0.72, 0.6],
]);

/** The visible forms of cutlery and small tools with a straight handle. */
export const CUTLERY_DRESSES = {
  steel: [[/^handle$/, STEEL]],
  // Round where the hook leaves it, then hammered flat.
  ladle: [[/^handle$/, carvedForm("y", [
    [0, 1, 1], [0.05, 1, 1], [0.12, 0.62, 1], [0.35, 0.7, 1], [0.6, 1, 0.92], [0.8, 1, 0.8], [0.95, 0.85, 0.7], [1, 0.8, 0.75],
  ])]],
  // Two scales, broad at the end, and a bolster before the blade.
  knife: [[/^handle$/, carvedForm("y", [
    [0, 0.7, 0.5, 2.4], [0.02, 0.9, 0.72, 2.4], [0.07, 1, 0.82, 2.4], [0.25, 0.96, 0.86, 2.4], [0.55, 0.94, 0.86, 2.4],
    [0.88, 0.86, 0.74, 2.4], [0.93, 0.86, 0.74, 2.4], [0.95, 1, 0.84, 2.4], [0.98, 1, 0.84, 2.4], [1, 0.92, 0.7, 2.4],
  ])]],
  // Cork rings swelled for the palm, down to the winding check.
  fishingRod: [[/^handle$/, turnedForm([
    [0.7, 0], [0.92, 0.01], [1, 0.04], [1, 0.1], [0.88, 0.17], [0.86, 0.26], [0.96, 0.4], [1, 0.5],
    [0.96, 0.62], [0.8, 0.8], [0.62, 0.95], [0.66, 0.96], [0.66, 0.985], [0.5, 1],
  ])]],
} as const satisfies Readonly<Record<string, readonly IDetailForm.Row[]>>;
