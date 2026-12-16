import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { IArchetypePlan } from "../model-assembly/IArchetypePlan";
import type { ICarPlanInputs } from "./ICarPlanInputs";
import type { ICarPlanOutputs } from "./ICarPlanOutputs";

/** Each body layout compiles on first use. No plan retains a vehicle instance. */
export const CAR_PLANS: Partial<Record<Car.Kind, IArchetypePlan<ICarPlanInputs, ICarPlanOutputs>>> = {};
