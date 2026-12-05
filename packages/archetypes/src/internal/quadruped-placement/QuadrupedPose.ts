import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { ordinaryPrepareQuadrupedPose } from "./ordinaryPrepareQuadrupedPose";
import type { IQuadrupedPosePlanPrepared } from "./IQuadrupedPosePlanPrepared";

/**
 * Prepare one animal for shared solved-world-chain pose emission.
 * Parameter animal: Source geometry and original contact identities; never changed.
 * Parameter parts: Carrier of every part, at the part's place; a bone part has none.
 * Parameter contacts: Carrier of every source affordance, at its place.
 * Returns: Reusable root/axial preview, exact non-limb floor support and
 * complete-limb sampling.
 * For invalid models, non-rigid frames, incomplete
 * carriers, broken neutral chains or a current solved chain the source cannot
 * close.
 */
export function QuadrupedPose<Id extends string, Dimension extends string>(
  animal: AutoMovieArchetype<Id, Dimension>,
  parts: readonly (AutoMovieArchetypeQuadrupedBody.Bone | undefined)[],
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[],
): IQuadrupedPosePlanPrepared<Id, Dimension> {
  return ordinaryPrepareQuadrupedPose(animal, parts, contacts);
}
