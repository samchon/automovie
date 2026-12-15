import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";

/**
 * A posed part's world origin.
 * @param sample A team horse's ride sample.
 * @param id The part's ID.
 * @returns The part's origin, in the world.
 * @throws {Error} For an ID no part carries, or a part without a transform.
 */
export function partEquineTeamArchetype(
  sample: AutoMovieArchetypeRide.ISample<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  id: string,
): IAutoMovieVector3 {
  const found: IAutoMovieModelPart | undefined = sample.archetype.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  const transform: IAutoMovieTransform | null | undefined = found?.transform;
  if (transform === undefined || transform === null)
    throw new Error(`team horse part ${id} is missing or unplaced`);
  return AutoMovieArchetypeFrame.compose(sample.placement, transform)
    .translation;
}
