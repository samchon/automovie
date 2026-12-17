import type {
  IAutoMovieMotionAckermannVehicleBinding,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionVehicleCourseBinding,
  IAutoMovieMotionVehicleDrive,
} from "@automovie/interface";

import { driveAckermann } from "../../nonhuman-transport/driveAckermann";
import { publishVehicleDrive } from "../../nonhuman-transport/vehicle-motion/publishVehicleDrive";
import { admitVehicleLinks } from "../../nonhuman-transport/vehicleAdmission";
import { vehicleRoles } from "../../nonhuman-transport/vehicleRoles";
import type { IAckermannGeneration } from "./IAckermannGeneration";

/**
 * Bind an owned car and course. A changed course can reuse the car's admitted
 * layout. A live surface must always be observed again in native fit order.
 */
export function bindAckermannDrive(
  vehicle: IAutoMovieMotionAckermannVehicleBinding,
  course: IAutoMovieMotionVehicleCourseBinding,
  previous?: IAckermannGeneration,
): IAckermannGeneration {
  const same: boolean =
    previous !== undefined &&
    previous.result.success &&
    previous.vehicle.name === vehicle.name &&
    Object.is(previous.vehicle.generation, vehicle.generation) &&
    previous.vehicle.value === vehicle.value;
  if (
    same && previous !== undefined && !previous.fitted &&
    previous.course.name === course.name &&
    Object.is(previous.course.generation, course.generation) &&
    previous.course.value === course.value &&
    !("surface" in course.value)
  ) return previous;
  const { entity, vehicle: sheet }: typeof vehicle.value = vehicle.value;
  if (!same) {
    const refusal: ReturnType<typeof admitVehicleLinks> = admitVehicleLinks(
      entity,
      vehicleRoles(sheet),
    );
    if (refusal !== null) return { vehicle, course, result: refusal };
  }
  const road: typeof course.value = course.value;
  const props: IAutoMovieMotionVehicleDrive.IProps<string> = {
    entity,
    vehicle: sheet,
    trajectory: road.trajectory,
    get slips(): typeof road.slips {
      return road.slips;
    },
    get surface(): typeof road.surface {
      return road.surface;
    },
  };
  const ride: ReturnType<typeof driveAckermann<string>> = driveAckermann(
    props,
    sheet,
    same ? previous?.layout : undefined,
  );
  if ("success" in ride) return { vehicle, course, result: ride };
  const result: IAutoMovieMotionVehicleDrive.IResult<string> = publishVehicleDrive(
    props,
    ride,
  );
  if (result.success) {
    const plan: IAutoMovieMotionEntityPlan = result.value;
    for (const instant of plan.instants) Object.freeze(instant);
    for (const cycle of plan.cycles) Object.freeze(cycle);
    Object.freeze(plan.instants);
    Object.freeze(plan.cycles);
    Object.freeze(plan);
    Object.freeze(result);
  }
  return { vehicle, course, result, layout: ride.layout, fitted: ride.fitted };
}
