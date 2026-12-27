import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { layeredForm } from "../detail-forms/layeredForm";

/** The single plates of a stack of which some are lifted, by their weights in kilograms. */
export function weightStackDress(
  mass: number,
  lifted: number,
): readonly IDetailForm.Row[] {
  const plates = (weight: number): IDetailForm.Dress =>
    layeredForm(
      Math.max(1, Math.round(weight / PLATE)),
      APPARATUS_DRESSES.sheetY,
    );
  return [
    [/^stack-lifted/, plates(lifted)],
    [/^stack-resting/, plates(mass - lifted)],
  ];
}

/** What one plate of a selectorized stack weighs on most machines, kilograms. */
const PLATE: number = 5;
