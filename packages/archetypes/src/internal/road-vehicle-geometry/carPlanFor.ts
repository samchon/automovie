import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import { CAR_PLANS } from "./CAR_PLANS";
import type { ICarPlanInputs } from "./ICarPlanInputs";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";
import { compileCarPlan } from "./compileCarPlan";

/** Shared dependency order. Only a reader's own binding holds results. */
export function carPlanFor(
  kind: Car.Kind,
): IArchetypePlan<ICarPlanInputs, ICarPlanOutputs> {
  CAR_PLANS[kind] ??= compileCarPlan(kind);
  return CAR_PLANS[kind];
}
