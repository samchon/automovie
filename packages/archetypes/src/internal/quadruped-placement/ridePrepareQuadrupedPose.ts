import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IPrepareQuadrupedPosePrepared } from "./IPrepareQuadrupedPosePrepared";
import { preparePrepareQuadrupedPose } from "./preparePrepareQuadrupedPose";

/**
 * Prepare the same pose with the private native ride emission surface.
 */
export function ridePrepareQuadrupedPose<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): IPrepareQuadrupedPosePrepared<Id, D> {
  return preparePrepareQuadrupedPose(animal, parts, contacts, true);
}
