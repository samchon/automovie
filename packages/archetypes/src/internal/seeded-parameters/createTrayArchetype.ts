import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeTray } from "../../props/household/AutoMovieArchetypeTray";
import { basketTrayConstruction } from "../tableware-geometry/basketTrayConstruction";
import { servingTrayTrayConstruction } from "../tableware-geometry/servingTrayTrayConstruction";
import { refuseArchetypeVariant } from "./refuseArchetypeVariant";

/**
 * Replay a saved tray variant with the original dimensions, identifier and
 * model choices.
 */
export function createTrayArchetype(
  params: AutoMovieArchetypeTray.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTray.Affordance,
  AutoMovieArchetypeTray.Dimension
> {
  const kind = params.kind;
  if (!Object.hasOwn(PRODUCERS, kind))
    return refuseArchetypeVariant("tray", "kind", kind, PRODUCERS);
  return PRODUCERS[kind](params, seed);
}

const PRODUCERS: Readonly<Record<
  AutoMovieArchetypeTray.Kind,
  (params: AutoMovieArchetypeTray.IParams, seed?: number) => AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeTray.Affordance,
    AutoMovieArchetypeTray.Dimension
  >
>> = {
  tray: servingTrayTrayConstruction,
  basket: basketTrayConstruction,
};
