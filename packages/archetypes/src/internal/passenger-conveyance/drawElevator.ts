import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { ELEVATOR_BANDS } from "./ELEVATOR_BANDS";
import { ELEVATOR_CARS } from "./ELEVATOR_CARS";
import { ELEVATOR_DOORS } from "./ELEVATOR_DOORS";
import { ELEVATOR_UNITS } from "./ELEVATOR_UNITS";

/** KONE's compatible clear heights. Each doorway leaves space for the header. */
export function drawElevator(
  params: AutoMovieArchetypeElevator.IParams,
  seed?: number,
): IAutoMovieModelDraw<AutoMovieArchetypeElevator.Dimension> {
  const { width, depth, returnDepth, door, callHeight, mass } = params;
  const low = { "2000": { figures: ELEVATOR_DOORS["2000"]! } };
  const medium = { ...low, "2100": { figures: ELEVATOR_DOORS["2100"]! } };
  const tall = { ...medium, "2200": { figures: ELEVATOR_DOORS["2200"]! } };
  const high = { ...tall, "2300": { figures: ELEVATOR_DOORS["2300"]! } };
  const car = (height: AutoMovieArchetypeElevator.Height, options: typeof low) => ({
    figures: ELEVATOR_CARS[height]!,
    choices: { doorway: { value: params.doorway, options } },
  });
  return {
    family: "elevator",
    units: ELEVATOR_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { width, depth, returnDepth, door, callHeight, mass },
    bands: ELEVATOR_BANDS,
    limits: {
      mass: { minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Positive authored empty car mass" },
    },
    choices: {
      car: {
        value: params.car,
        options: {
          "2100": car("2100", low),
          "2200": car("2200", medium),
          "2300": car("2300", tall),
          "2400": car("2400", high),
        },
      },
    },
  };
}
