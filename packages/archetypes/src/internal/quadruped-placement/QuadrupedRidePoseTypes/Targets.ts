import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { Target } from "./Target";

/**
 * Each limb's target, at the limb's name.
 */
export type Targets = Record<AutoMovieArchetypeQuadrupedBody.Limb, Target>;
