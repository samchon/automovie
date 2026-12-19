import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createEquidArchetype } from "../equine-equipment/createEquidArchetype";
import { DONKEY_ARCHETYPE } from "./DONKEY_ARCHETYPE";
import { DONKEY_PROFILE } from "./DONKEY_PROFILE";

/** A donkey with its tack. */
export function createDonkeyArchetype(
  params: AutoMovieArchetypeEquine.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEquine.Affordance,
  AutoMovieArchetypeEquine.Dimension
> {
  return createEquidArchetype(
    {
      archetype: DONKEY_ARCHETYPE,
      axis: "breed",
      profiles: { donkey: DONKEY_PROFILE },
    },
    params,
    seed,
  );
}
