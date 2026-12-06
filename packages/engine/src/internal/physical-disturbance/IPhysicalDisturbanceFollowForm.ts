import type { AutoMovieEnginePhysicalDisturbanceForm } from "../../physics/AutoMovieEnginePhysicalDisturbanceForm";
import type { AutoMovieEnginePhysicalIcpPlannerTools } from "../../physics/AutoMovieEnginePhysicalIcpPlannerTools";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";

/**
 * A form of the reference and its readers.
 *
 * `crossing` is undefined for a support that never holds the pivot.
 */
export interface IPhysicalDisturbanceFollowForm {
  form: AutoMovieEnginePhysicalDisturbanceForm.IForm;
  value: (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState;
  shift: (start: number) => AutoMovieEnginePhysicalDisturbanceForm.IForm;
  crossing: ReturnType<IPhysicalDisturbanceFollowHold["crossing"]> | undefined;
}
