import type { AutoMovieCorePhysicalStancePressure } from "../../physics/contact/AutoMovieCorePhysicalStancePressure";
import { PHYSICAL_STANCE_PRESSURE_BIPED_MOMENTUM_WEIGHT } from "./PHYSICAL_STANCE_PRESSURE_BIPED_MOMENTUM_WEIGHT";
import { PHYSICAL_STANCE_PRESSURE_BIPED_YAW_WEIGHT } from "./PHYSICAL_STANCE_PRESSURE_BIPED_YAW_WEIGHT";
import { pressurePhysicalStancePressureCommand } from "./pressurePhysicalStancePressureCommand";

export function objectivePhysicalStancePressure(
  input: AutoMovieCorePhysicalStancePressure.IObjectiveInput,
): AutoMovieCorePhysicalStancePressure.IObjective {
  return {
    force: PHYSICAL_STANCE_PRESSURE_BIPED_MOMENTUM_WEIGHT,
    ...(input.swinging
      ? { yaw: { center: input.center, weight: PHYSICAL_STANCE_PRESSURE_BIPED_YAW_WEIGHT } }
      : {}),
    ...pressurePhysicalStancePressureCommand(input.outlines, input.point),
  };
}
