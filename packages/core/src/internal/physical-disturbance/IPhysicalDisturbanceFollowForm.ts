import type { AutoMovieCorePhysicalDisturbanceForm } from "../../physics/dynamics/AutoMovieCorePhysicalDisturbanceForm";
import type { AutoMovieCorePhysicalIcpPlannerTools } from "../../physics/solver/AutoMovieCorePhysicalIcpPlannerTools";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";

/**
 * A form of the reference and its readers.
 *
 * `crossing` is undefined for a support that never holds the pivot.
 */
export interface IPhysicalDisturbanceFollowForm {
  form: AutoMovieCorePhysicalDisturbanceForm.IForm;
  value: (t: number) => AutoMovieCorePhysicalIcpPlannerTools.IState;
  shift: (start: number) => AutoMovieCorePhysicalDisturbanceForm.IForm;
  crossing: ReturnType<IPhysicalDisturbanceFollowHold["crossing"]> | undefined;
}
