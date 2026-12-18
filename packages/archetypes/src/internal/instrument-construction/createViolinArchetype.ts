import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeViolin } from "../../models/music/AutoMovieArchetypeViolin";
import { declareViolin } from "../stringed-instruments/declareViolin";
import { drawInstrument } from "./drawInstrument";

/** A violin with four bowed-string contacts and a neck grasp. */
export function createViolinArchetype(
  params: AutoMovieArchetypeViolin.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeViolin.Affordance,
  AutoMovieArchetypeViolin.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawInstrument("violin", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareViolin(dimensions.value, params.id));
}
