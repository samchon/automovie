import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrebuchet } from "../../siege/AutoMovieArchetypeTrebuchet";
import { canonicalizeTrebuchetTransform } from "./canonicalizeTrebuchetTransform";

/**
 * Normalize signed zero across all rest part transforms and affordance frames
 * of a freshly constructed trebuchet archetype.
 *
 * @param engine The trebuchet archetype to canonicalize in place.
 * @returns The same trebuchet archetype instance with canonical rest frames.
 */
export function canonicalizeTrebuchetModel(
  engine: AutoMovieArchetype<
    AutoMovieArchetypeTrebuchet.Affordance,
    AutoMovieArchetypeTrebuchet.Dimension
  >,
): AutoMovieArchetype<
  AutoMovieArchetypeTrebuchet.Affordance,
  AutoMovieArchetypeTrebuchet.Dimension
> {
  for (const part of engine.parts as IAutoMovieModelPart[]) {
    if (part.transform !== null) {
      part.transform = canonicalizeTrebuchetTransform(part.transform);
    }
  }
  for (
    const affordance of
    engine.affordances as IAutoMovieAffordance<AutoMovieArchetypeTrebuchet.Affordance>[]
  ) {
    affordance.frame = canonicalizeTrebuchetTransform(affordance.frame);
  }
  return engine;
}
