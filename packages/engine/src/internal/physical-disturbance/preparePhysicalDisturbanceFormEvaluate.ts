import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import { preparePhysicalDisturbanceFormIndex } from "./preparePhysicalDisturbanceFormIndex";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

export function preparePhysicalDisturbanceFormEvaluate(
  reference: AutoMovieEnginePhysicalDisturbanceForm.IReference,
  omega: number,
): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
  const values: readonly ((
    t: number,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IState)[] = reference.map(
    (form: AutoMovieEnginePhysicalDisturbanceForm.IForm) =>
      preparePhysicalDisturbanceFormValue(form, omega),
  );
  const index: (t: number) => number = preparePhysicalDisturbanceFormIndex(
    reference,
  );
  return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState =>
    values[index(t)]!(t);
}
