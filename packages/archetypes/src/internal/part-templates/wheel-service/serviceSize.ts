import { AutoMovieArchetypeWheelService as WheelService } from "../../../models/vehicles/land/AutoMovieArchetypeWheelService";
import type { PartMeasure } from "../mechanism/PartMeasure";
import { sized } from "../mechanism/sized";

/** The sizes that the parts of one wheel change share: what is stated over the reference. */
export function serviceSize({
  mass: _mass,
  drawings: _drawings,
  ...stated
}: WheelService.IPartParams): Readonly<Record<keyof WheelService.ISizes, PartMeasure>> {
  return sized<keyof WheelService.ISizes>(WheelService.REFERENCE, stated);
}
