import type { IDetailForm } from "../../detail-forms/IDetailForm";
import { ringForm } from "../../detail-forms/ringForm";

/** A contoured ring with an open bore at a stated share of its outer radius. */
export function contouredRing(bore: number): IDetailForm.Dress {
  return ringForm(
    [
      [0.2, 0],
      [0.8, 0],
      [0.97, 0.06],
      [1, 0.18],
      [1, 0.82],
      [0.97, 0.94],
      [0.8, 1],
      [0.2, 1],
      [0.03, 0.94],
      [0, 0.82],
      [0, 0.18],
      [0.03, 0.06],
    ],
    bore,
  );
}
