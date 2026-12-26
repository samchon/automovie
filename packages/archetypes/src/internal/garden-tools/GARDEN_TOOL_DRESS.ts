import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { slabForm } from "../detail-forms/slabForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** A six-sided nut whose flats lie inside the round it replaces. */
const HEXAGON: IDetailForm.Outline = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0], [-0.5, -0.866], [0.5, -0.866]];

/** The bolt of a pair of shears, its nut and the rolled rim of a nursery pot. */
export const GARDEN_TOOL_DRESS: readonly IDetailForm.Row[] = [
  [/^bolt$/, turnedForm([[1, 0], [1, 0.35], [0.94, 0.62], [0.76, 0.86], [0.42, 1], [0.34, 1], [0.34, 0.6], [0, 0.6]])],
  [/^nut$/, slabForm("y", HEXAGON, [[0, 0.88], [0.2, 1], [1, 1]])],
  // The band turns out over the wall and ends in a round lip.
  [/^rim$/, ringForm([
    [0.4, 0], [0.7, 0.02], [0.8, 0.08], [0.84, 0.72], [1, 0.78], [1, 0.94], [0.8, 1], [0.2, 1], [0, 0.94], [0, 0],
  ])],
];
