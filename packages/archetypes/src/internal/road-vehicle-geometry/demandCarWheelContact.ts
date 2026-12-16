import type { IAutoMovieAffordance, IAutoMovieAffordanceCoupling } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import type { ICarWheelFacts } from "./ICarWheelFacts";
import type { ICarWheelStation } from "./ICarWheelStation";
import { carSteeringRows } from "./carSteeringRows";
import { carWheelAffordance } from "./carWheelAffordance";
import { carWheelSite } from "./carWheelSite";
import { demandCarWheelCentre } from "./demandCarWheelCentre";

/**
 * Emit one declared road-wheel contact from the lazily demanded layout. A site
 * reads rest geometry alone. A full contact adds travel and, on a steering
 * input, a fresh copy of the steering rows tabulated once per admitted draw.
 */
export function demandCarWheelContact(
  d: ICarBodyLayout["d"],
  facts: ICarWheelFacts,
  station: ICarWheelStation,
  id: AutoMovieArchetypeCar.Affordance,
  geometryOnly: boolean,
): IAutoMovieAffordance<AutoMovieArchetypeCar.Affordance> {
  const { name } = station;
  const centre: ReturnType<typeof demandCarWheelCentre> = demandCarWheelCentre(d, facts, station);
  let rows: IAutoMovieAffordanceCoupling.IPoint[] | undefined;
  if (!geometryOnly && station.steer === id) {
    rows = facts.rows?.[name];
    if (rows === undefined) {
      rows = carSteeringRows(d, centre.x);
      facts.rows = { ...facts.rows, [name]: rows };
    }
    rows = rows.map((point) => ({ ...point }));
  }
  const value: IAutoMovieAffordance<AutoMovieArchetypeCar.Affordance> = geometryOnly
    ? carWheelSite(station, centre, id)
    : carWheelAffordance(d, station, centre, id, rows);
  value.frame = AutoMovieArchetypeFrame.move(AutoMovieArchetypeFrame.STILL, value.frame);
  return value;
}
