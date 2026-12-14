import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { IEquineEncounterBar } from "./IEquineEncounterBar";
import { barEquineEncounter } from "./barEquineEncounter";

/**
 * A part's world centre in a sample.
 */
export function centerEquineEncounter<Id extends string, D extends string>(
  sample: AutoMovieArchetypeRide.ISample<Id, D>,
  id: string,
): IAutoMovieVector3 {
  const shape: IEquineEncounterBar = barEquineEncounter(sample.archetype, id);
  return AutoMovieArchetypeFrame.point(
    sample.placement,
    AutoMovieCoreVector3.prepareLerp(shape.from, shape.to)(0.5),
  );
}
