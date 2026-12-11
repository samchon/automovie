import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

/**
 * A prepared tail's follow-through at a second, using the displayed
 * hindquarters frame shared by the body's pose.
 */
export type QuadrupedTailFollow<Id extends string, D extends string> = (
  model: AutoMovieArchetype<Id, D>,
  placement: IAutoMovieTransform,
  t: number,
  anchor: IAutoMovieTransform,
) => AutoMovieArchetype<Id, D>;
