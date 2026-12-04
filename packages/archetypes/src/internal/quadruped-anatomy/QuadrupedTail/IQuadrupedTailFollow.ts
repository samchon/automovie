import type { IAutoMovieTransform } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

/*
 * A prepared tail's follow-through: the posed model under its placement at a
 * second, its tail swung.
 */
type Follow<Id extends string, D extends string> = (
  model: AutoMovieArchetype<Id, D>,
  placement: IAutoMovieTransform,
  t: number,
) => AutoMovieArchetype<Id, D>;

export type { Follow as IQuadrupedTailFollow };
