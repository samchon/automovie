import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";
import type * as QuadrupedPosePlan from "../QuadrupedPosePlan";

import { prepare } from "./prepare";

/*
 * The private ride owner's achieved-geometry emission surface.
 */
/**
 * Prepare one animal for shared solved-world-chain pose emission.
 * Parameter animal: Source geometry and original contact identities; never
 * changed.
 * Parameter parts: Carrier of every non-bone part.
 * Parameter contacts: Carrier of every source affordance.
 * Returns: Reusable root/axial preview, exact non-limb floor support and
 * complete-limb sampling.
 * For invalid models, non-rigid frames, incomplete
 * carriers, broken neutral chains or a current solved chain the source
 * cannot close.
 */
export function ordinary<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): QuadrupedPosePlan.IPrepared<Id, D> {
  return prepare(animal, parts, contacts);
}
