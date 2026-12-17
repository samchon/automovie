import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { CAR_DOOR_ROLES } from "./CAR_DOOR_ROLES";
import type { CarEmission } from "./CarEmission";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarDoorStation } from "./ICarDoorStation";
import type { ICarShell } from "./ICarShell";
import { addCarCabinDoor } from "./addCarCabinDoor";
import { carDoorStation } from "./carDoorStation";

/** Emit the front pair and any rear pair in the declared door order. */
export function hingedCarDoors(
  builder: AutoMovieArchetypeBuilder<Car.Affordance, Car.Dimension>,
  l: ICarShell & Pick<ICarBodyLayout, "kind" | "side" | "window" | "top" | "d">,
  emission: CarEmission = "both",
): void {
  for (const role of CAR_DOOR_ROLES) {
    const station: ICarDoorStation | undefined = carDoorStation(
      l,
      l.kind,
      l.side,
      role,
    );
    if (station === undefined) continue;
    addCarCabinDoor(
      builder,
      l,
      role,
      station.sign,
      station.hinge,
      station.end,
      station.pillar,
      emission,
    );
  }
}
