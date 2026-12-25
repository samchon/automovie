import type { IBinding } from "../binding/IBinding";
import { placementStations } from "./placementStations";

/** Whether a placement follows something of the scene. Any other one is a function of the clock alone. */
export function framesPerformer(
  placement: IBinding["shot"]["placement"],
): boolean {
  if (placement.type === "move" && placement.around !== undefined) return true;
  if (
    placement.type === "keys" &&
    placement.keys.slice(0, -1).some((key): boolean => key.around !== undefined)
  )
    return true;
  return placementStations(placement).some((station): boolean => {
    if (station.type === "fixed" || station.type === "path") return false;
    return station.type !== "aim" || (station.target.type !== "point" && station.target.type !== "path");
  });
}
