import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeSaloonDoor } from "../../models/architecture/building/AutoMovieArchetypeSaloonDoor";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { ISaloonDoorChoices } from "./ISaloonDoorChoices";
import { SALOON_DOOR_BANDS } from "./SALOON_DOOR_BANDS";
import { SALOON_DOOR_OPENINGS } from "./SALOON_DOOR_OPENINGS";
import { SALOON_DOOR_UNITS } from "./SALOON_DOOR_UNITS";
import { declareSaloonDoor } from "./declareSaloonDoor";

/** Draw and compile two independently hinged leaves across an opening. */
export function createSaloonDoorArchetype(
  params: AutoMovieArchetypeSaloonDoor.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSaloonDoor.Affordance,
  AutoMovieArchetypeSaloonDoor.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeSaloonDoor.Dimension,
    ISaloonDoorChoices
  >({
    family: "saloonDoor",
    units: SALOON_DOOR_UNITS,
    seed,
    fixed: params,
    bands: SALOON_DOOR_BANDS,
    choices: { size: { value: params.size, options: SALOON_DOOR_OPENINGS } },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSaloonDoor(dimensions.value, params.id),
  );
}
