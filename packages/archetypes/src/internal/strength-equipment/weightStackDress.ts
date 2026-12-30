import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { layeredForm } from "../detail-forms/layeredForm";

/** The single plates of a stack of which some are lifted, by their weights in kilograms. */
export function weightStackDress(
  mass: number,
  lifted: number,
): readonly IDetailForm.Row[] {
  const plates = (weight: IDetailForm.Length<never>): IDetailForm.Dress =>
    layeredForm(
      {
        operator: "max", left: 1,
        right: { function: "floor", of: sum<never>(0.5, quotient<never>(weight, PLATE)) },
      },
      APPARATUS_DRESSES.sheetY,
    );
  return [
    [/^stack-lifted/, plates(lifted)],
    [/^stack-resting/, plates(difference<never>(mass, lifted))],
  ];
}

/** What one plate of a selectorized stack weighs on most machines, kilograms. */
const PLATE: number = 5;
