import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { QuadrupedRidePoseTypesTarget } from "./QuadrupedRidePoseTypesTarget";

/**
 * Each limb's target, at the limb's name.
 */
export type QuadrupedRidePoseTypesTargets = Record<AutoMovieArchetypeQuadrupedBody.Limb, QuadrupedRidePoseTypesTarget>;
