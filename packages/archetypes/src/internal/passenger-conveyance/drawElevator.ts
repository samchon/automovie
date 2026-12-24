import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { withReference } from "../authored-measures/withReference";
import { ELEVATOR_BANDS } from "./ELEVATOR_BANDS";
import { ELEVATOR_CARS } from "./ELEVATOR_CARS";
import { ELEVATOR_DOORS } from "./ELEVATOR_DOORS";
import { ELEVATOR_REFERENCE } from "./ELEVATOR_REFERENCE";
import { ELEVATOR_UNITS } from "./ELEVATOR_UNITS";

/**
 * The lift's sizes. The two heights are a pair the maker lists, chosen by name or by
 * the seed, unless the author states both.
 */
export function drawElevator(
  params: AutoMovieArchetypeElevator.IParams,
  seed?: number,
): IAutoMovieModelDraw<Dimension> {
  const published = statedOrPublished<Dimension>(
    ELEVATOR_BANDS,
    ELEVATOR_UNITS,
    params,
  );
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
      fixed: { ...params, height: heights?.car, doorHeight: heights?.door },
      bands: published.bands,
      limits: {
        ...published.limits,
        ...authoredLimits<Dimension>(ELEVATOR_UNITS, {
          mass: "The empty car's authored mass.",
          ...(own
            ? {
                height: "The author's car has a height.",
                doorHeight: "The author's door has a height.",
              }
            : {}),
        }),
      },
      constraints: [
        {
          terms: { height: 1, doorHeight: -1 },
          minimum: 0.001,
          reason: "A header closes the car over the door.",
        },
        {
          terms: { width: 1, door: -1 },
          minimum: 0.001,
          reason: "A front return stands on each side of the door.",
        },
        {
          terms: { depth: 1, returnDepth: -1 },
          minimum: params.wall,
          reason: "The leaves slide in front of the front returns.",
        },
      ],
      ...(own ? {} : { choices: { car: { value: car, options: listCars(doorway) } } }),
    },
    ELEVATOR_REFERENCE,
  );
}
type Dimension = AutoMovieArchetypeElevator.Dimension;

type Doorways = Readonly<Record<string, IAutoMovieModelOption<Dimension>>>;

/** The maker's cars, each with the doorways whose header it leaves space for. */
function listCars(
  doorway: AutoMovieArchetypeElevator.Height | undefined,
): Record<string, IAutoMovieModelOption<Dimension>> {
  const low: Doorways = { "2000": { figures: ELEVATOR_DOORS["2000"]! } };
  const medium: Doorways = {
    ...low,
    "2100": { figures: ELEVATOR_DOORS["2100"]! },
  };
  const tall: Doorways = {
    ...medium,
    "2200": { figures: ELEVATOR_DOORS["2200"]! },
  };
  const high: Doorways = {
    ...tall,
    "2300": { figures: ELEVATOR_DOORS["2300"]! },
  };
  const car = (height: AutoMovieArchetypeElevator.Height, options: Doorways) => ({
    figures: ELEVATOR_CARS[height]!,
    choices: { doorway: { value: doorway, options } },
  });
  return {
    "2100": car("2100", low),
    "2200": car("2200", medium),
    "2300": car("2300", tall),
    "2400": car("2400", high),
  };
}
