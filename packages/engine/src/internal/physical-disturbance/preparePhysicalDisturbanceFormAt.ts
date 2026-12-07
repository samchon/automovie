import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import { preparePhysicalDisturbanceFormIndex } from "./preparePhysicalDisturbanceFormIndex";

export function preparePhysicalDisturbanceFormAt(reference: AutoMovieEnginePhysicalDisturbanceForm.IReference): (t: number) => AutoMovieEnginePhysicalDisturbanceForm.IForm {
  const index: (t: number) => number = preparePhysicalDisturbanceFormIndex(
    reference,
  );
  return (t: number): AutoMovieEnginePhysicalDisturbanceForm.IForm => reference[index(
    t,
  )]!;
}
