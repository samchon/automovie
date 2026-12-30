import type { IAutoMovieModelOption } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { ELEVATOR_CARS } from "./ELEVATOR_CARS";
import { ELEVATOR_DOORS } from "./ELEVATOR_DOORS";

type Dimension = AutoMovieArchetypeElevator.Dimension;
type Doorways = Readonly<Record<string, IAutoMovieModelOption<Dimension>>>;

/** The maker's cars, each with the doorways whose header it leaves space for. */
export function elevatorCars(
  doorway: AutoMovieArchetypeElevator.Height | undefined,
): Record<string, IAutoMovieModelOption<Dimension>> {
  const low: Doorways = { "2000": { figures: ELEVATOR_DOORS["2000"] } };
  const medium: Doorways = {
    ...low,
    "2100": { figures: ELEVATOR_DOORS["2100"] },
  };
  const tall: Doorways = {
    ...medium,
    "2200": { figures: ELEVATOR_DOORS["2200"] },
  };
  const high: Doorways = {
    ...tall,
    "2300": { figures: ELEVATOR_DOORS["2300"] },
  };
  const car = (height: keyof typeof ELEVATOR_CARS, options: Doorways) => ({
    figures: ELEVATOR_CARS[height],
    choices: { doorway: { value: doorway, options } },
  });
  return {
    "2100": car("2100", low),
    "2200": car("2200", medium),
    "2300": car("2300", tall),
    "2400": car("2400", high),
  };
}
