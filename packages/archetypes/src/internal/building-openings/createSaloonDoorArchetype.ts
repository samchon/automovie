import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { SALOON_DOOR_BANDS } from "./SALOON_DOOR_BANDS";
import { SALOON_DOOR_BUILD } from "./SALOON_DOOR_BUILD";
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
  const { opening, height, thickness, gap, mass } = params;
  const draw: IAutoMovieModelDraw<AutoMovieArchetypeSaloonDoor.Dimension> = {
    family: "saloonDoor",
    units: SALOON_DOOR_UNITS,
    ...(seed === undefined ? {} : { seed }),
    fixed: { opening, height, thickness, gap, mass },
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
    choices: {
      sizes: specimenChoice<AutoMovieArchetypeSaloonDoor.Dimension>(
        params.sizes,
        SALOON_DOOR_BANDS,
        SALOON_DOOR_UNITS,
        undefined,
        {
          choices: {
            size: { value: params.size, options: SALOON_DOOR_OPENINGS },
          },
          fixes: ["opening"],
        },
      ),
    },
  };
  return declareSaloonDoor(params, draw, {
    ...SALOON_DOOR_BUILD,
    ...params.build,
  });
}
