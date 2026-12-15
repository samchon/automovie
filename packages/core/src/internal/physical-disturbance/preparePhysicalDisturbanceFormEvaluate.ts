import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import { preparePhysicalDisturbanceFormIndex } from "./preparePhysicalDisturbanceFormIndex";
import { preparePhysicalDisturbanceFormValue } from "./preparePhysicalDisturbanceFormValue";

export function preparePhysicalDisturbanceFormEvaluate(
  reference: AutoMovieCorePhysicalDisturbanceForm.IReference,
  omega: number,
): (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState {
  const values: readonly ((
    t: number,
  ) => AutoMovieCorePhysicalIcpPlannerTools.IState)[] = reference.map(
    (form: AutoMovieCorePhysicalDisturbanceForm.IForm) =>
      preparePhysicalDisturbanceFormValue(form, omega),
  );
  const index: (t: number) => number = preparePhysicalDisturbanceFormIndex(
    reference,
  );
  return (t: number): AutoMovieCorePhysicalIcpPlannerTools.IState =>
    values[index(t)]!(t);
}
