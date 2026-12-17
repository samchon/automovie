import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormIndex } from "./preparePhysicalDisturbanceFormIndex";

export function preparePhysicalDisturbanceFormAt(
  reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
): (
  t: number,
) => AutoMovieCorePhysicalDisturbanceForm.IForm {
  const index: (t: number) => number = preparePhysicalDisturbanceFormIndex(
    reference,
  );
  return (t: number): AutoMovieCorePhysicalDisturbanceForm.IForm => reference[index(
    t,
  )]!;
}
