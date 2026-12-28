import { atMoment as build } from "@automovie/config/test-inputs";
import type { AutoMovieResolvedNumbers, IAutoMovieInstantNamed } from "@automovie/interface";

/** A declared moment, or some seconds after it. */
export function atMoment(id: string, offset?: number): AutoMovieResolvedNumbers<IAutoMovieInstantNamed> {
  return build(id, offset);
}
