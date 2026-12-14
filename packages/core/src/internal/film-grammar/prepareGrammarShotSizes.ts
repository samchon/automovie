import type { IAutoMovieNormalizedGrammarShot } from "@automovie/interface";

import type { IGrammarShotSizes } from "./IGrammarShotSizes";
import { measureGrammarShotSize } from "./measureGrammarShotSize";

/**
 * Measure, once, each shot boundary a film-grammar check reads, in shot order.
 *
 * The shot-size check reads both boundaries of a shot that declares a size.
 * A cut reads its incoming shot's start, and its outgoing shot's end when both
 * shots share a primary subject.
 *
 * @param shots Normalized shots in edit order.
 * @returns Each shot's boundary sizes, by shot index.
 */
export function prepareGrammarShotSizes(
  shots: readonly IAutoMovieNormalizedGrammarShot[],
): IGrammarShotSizes[] {
  return shots.map(
    (
      shot: IAutoMovieNormalizedGrammarShot,
      index: number,
    ): IGrammarShotSizes => {
      const declared: boolean = shot.declaredShotSize !== null;
      const next: IAutoMovieNormalizedGrammarShot | undefined =
        shots[index + 1];
      const shared: boolean =
        next !== undefined &&
        shot.primarySubject !== null &&
        shot.primarySubject === next.primarySubject;
      return {
        start:
          declared || index !== 0
            ? measureGrammarShotSize(shot, "start")
            : null,
        end: declared || shared ? measureGrammarShotSize(shot, "end") : null,
      };
    },
  );
}
