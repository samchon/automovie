import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * Each limb's solved world joint points, the hoof endpoint last.
 */
export type QuadrupedPosePlanLimbs = Readonly<
  Record<AutoMovieArchetypeQuadrupedBody.Limb, readonly IAutoMovieVector3[]>
>;
