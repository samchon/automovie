import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { workedEdge } from "../detail-forms/workedEdge";

/**
 * What high detail shows of the rigid parts of a bow or a crossbow. A limb changes its form with
 * the string and keeps the surface that it has.
 */
export const BOW_DRESS: readonly IDetailForm.Row[] = [
  // The rail stays flat along the top of the stock and the fore-end, over a round keel.
  [/^(stock|foreStock)$/, slabForm("z", [
    [1, 1], [-1, 1], [-1, -0.4], [-0.92, -0.63], [-0.71, -0.82], [-0.38, -0.95],
    [0, -1], [0.38, -0.95], [0.71, -0.82], [0.92, -0.63], [1, -0.4],
  ], [[0, 1], [1, 1]])],
  // A rigid middle that is slimmest at the hand and thickens to a pocket for either limb.
  [/^riser$/, turnedForm([
    [0.6, 0], [0.92, 0, 0.12], [1, 0, 0.4], [1, 0.12], [0.86, 0.15], [0.78, 0.36], [0.78, 0.64], [0.86, 0.85],
    [1, 0.88], [1, 1, -0.4], [0.92, 1, -0.12], [0.6, 1],
  ])],
  // Forged of one bar with its corners bent round. Insets are shares of the ring's width.
  [/^stirrup$/, workedEdge("x", [[0, 0.02], [0.03, 0.006], [0.08, 0], [0.92, 0], [0.97, 0.006], [1, 0.02]], 0.12)],
  // A cranequin's case: a riveted cover on a drum, with the axle's boss in its middle.
  [/^gearCase$/, turnedForm([
    [0.94, 0], [1, 0.06], [1, 0.72], [0.95, 0.74], [0.95, 0.8], [0.99, 0.82], [0.99, 0.9], [0.95, 0.94],
    [0.42, 0.94], [0.38, 1], [0, 1],
  ])],
  [/^crankGrip$/, ROUND_DRESSES.contouredGrip],
];
