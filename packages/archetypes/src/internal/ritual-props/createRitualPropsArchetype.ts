import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRitualProps } from "../../models/props/household/AutoMovieArchetypeRitualProps";
import { createIncenseBurner } from "./createIncenseBurner";
import { createIncenseStick } from "./createIncenseStick";
import { createMeditationCushion } from "./createMeditationCushion";
import { createPrayerMat } from "./createPrayerMat";

/** Build one ritual prop through its own builder. */
export function createRitualPropsArchetype(
  params: AutoMovieArchetypeRitualProps.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRitualProps.Affordance,
  AutoMovieArchetypeRitualProps.Dimension
> {
  switch (params.kind) {
    case "meditationCushion":
      return createMeditationCushion(params, seed);
    case "prayerMat":
      return createPrayerMat(params, seed);
    case "incenseStick":
      return createIncenseStick(params, seed);
    case "incenseBurner":
      return createIncenseBurner(params, seed);
  }
}
