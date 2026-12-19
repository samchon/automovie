import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDimensions,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { ELEVATOR_BANDS } from "./ELEVATOR_BANDS";
import { ELEVATOR_CARS } from "./ELEVATOR_CARS";
import { ELEVATOR_DOORS } from "./ELEVATOR_DOORS";
import { ELEVATOR_UNITS } from "./ELEVATOR_UNITS";
import type { IElevatorChoices } from "./IElevatorChoices";

/** A lift car's heights and dimensions; a car takes only doors below it. */
export function drawElevator(
  params: AutoMovieArchetypeElevator.IParams,
  seed: number | undefined,
): AutoMovieArchetype.IAdmission<
  IAutoMovieModelDimensions<
    AutoMovieArchetypeElevator.Dimension,
    IElevatorChoices
  >
> {
  const cars = Object.entries(ELEVATOR_CARS).map(([car, figures]) => [
    car,
    {
      figures,
      choices: {
        doorway: {
          value: params.doorway,
          options: Object.fromEntries(
            Object.entries(ELEVATOR_DOORS)
              .filter(([door]) => door < car)
              .map(([door, height]) => [door, { figures: height }]),
          ),
        },
      },
    } satisfies IAutoMovieModelOption<AutoMovieArchetypeElevator.Dimension>,
  ]);
  return AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeElevator.Dimension,
    IElevatorChoices
  >({
    family: "elevator",
    units: ELEVATOR_UNITS,
    seed,
    fixed: params,
    bands: ELEVATOR_BANDS,
    choices: { car: { value: params.car, options: Object.fromEntries(cars) } },
  });
}
