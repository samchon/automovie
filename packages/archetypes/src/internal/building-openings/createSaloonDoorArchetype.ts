import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { SALOON_DOOR_BANDS } from "./SALOON_DOOR_BANDS";
import { SALOON_DOOR_OPENINGS } from "./SALOON_DOOR_OPENINGS";
import { SALOON_DOOR_UNITS } from "./SALOON_DOOR_UNITS";
import { declareSaloonDoor } from "./declareSaloonDoor";

/** Declare two independently hinged leaves across an opening. */
export function createSaloonDoorArchetype(
  params: AutoMovieArchetypeSaloonDoor.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSaloonDoor.Affordance,
  AutoMovieArchetypeSaloonDoor.Dimension
> {
  const { height, thickness, gap, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeSaloonDoor.Dimension> = {
    family: "saloonDoor",
    units: SALOON_DOOR_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { height, thickness, gap, mass },
    bands: SALOON_DOOR_BANDS,
    limits: {
      gap: {
        required: true,
        minimum: 0,
        maximum: null,
        unit: "m",
        source: "Nonnegative authored clearance from floor to saloon leaves",
      },
      mass: {
        required: true,
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "kg",
        source: "Positive authored mass of the paired saloon door leaves",
      },
    },
    choices: { size: { value: params.size, options: SALOON_DOOR_OPENINGS } },
  };
  return declareSaloonDoor(params, draw);
}
