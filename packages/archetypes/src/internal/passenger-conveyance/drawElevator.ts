import type {
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { ELEVATOR_BANDS } from "./ELEVATOR_BANDS";
import { elevatorCars } from "./elevatorCars";
import { ELEVATOR_REFERENCE } from "./ELEVATOR_REFERENCE";
import { elevatorFit } from "./elevatorFit";
import { elevatorSizes } from "./elevatorSizes";
import { ELEVATOR_UNITS } from "./ELEVATOR_UNITS";

/**
 * The lift's sizes. The two heights are a pair the maker lists, chosen by name or by
 * the seed, unless the author states both.
 */
export function drawElevator(
  params: AutoMovieArchetypeElevator.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const { heights, car, doorway } = params;
  // A maker's car named beside the author's own heights is reported for its figures.
  const own = heights !== undefined &&
    car === undefined &&
    doorway === undefined;
  return withReference<Dimension>(
    {
      family: "elevator",
      units: ELEVATOR_UNITS,
      ...(seed === undefined ? {} : { seed }),
      fixed: {
        ...elevatorSizes<number>(params, params.panel),
        height: heights?.car, doorHeight: heights?.door,
      },
      bands: ELEVATOR_BANDS,
      limits: {
        ...authoredLimits<Dimension>(ELEVATOR_UNITS, {
          mass: "The empty car's mass.",
          ...(own
            ? {
                height: "The author's car has a height.",
                doorHeight: "The author's door has a height.",
              }
            : {}),
        }),
      },
      constraints: elevatorFit(params.wall, params.aside ?? 0, params.leaves),
      ...(own ? {} : { choices: { car: { value: car, options: elevatorCars(doorway) } } }),
    },
    elevatorSizes<number>(ELEVATOR_REFERENCE, params.panel),
  );
}
type Dimension = AutoMovieArchetypeElevator.Dimension;
