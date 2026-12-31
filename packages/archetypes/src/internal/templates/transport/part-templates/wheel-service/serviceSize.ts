import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { WHEEL_SERVICE_SIZE } from "../../wheel-service/WHEEL_SERVICE_SIZE";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { sized } from "../mechanism/sized";

/** The sizes that the parts of one wheel change share: what is stated over the reference. */
export function serviceSize({
  mass: _mass,
  drawings: _drawings,
  ...stated
}: AutoMovieArchetypeWheelService.IPartParams): Readonly<Record<keyof AutoMovieArchetypeWheelService.ISizes, PartMeasure>> {
  return sized<keyof AutoMovieArchetypeWheelService.ISizes>(WHEEL_SERVICE_SIZE, stated);
}
