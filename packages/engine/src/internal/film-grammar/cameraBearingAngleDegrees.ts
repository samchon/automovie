import { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineGrammarEpsilon } from "../../film/AutoMovieEngineGrammarEpsilon";

/**
 * Degrees between camera bearings across a cut; 180 when their length product
 * is at or below AutoMovieEngineGrammarEpsilon.
 */
export function cameraBearingAngleDegrees(
  previousSubject: IAutoMovieVector3,
  incomingSubject: IAutoMovieVector3,
  previousCamera: IAutoMovieVector3,
  incomingCamera: IAutoMovieVector3,
): number {
  const previous: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    previousCamera,
    previousSubject,
  );
  const incoming: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    incomingCamera,
    incomingSubject,
  );
  const lengths: number = AutoMovieEngineVector3.length(previous) * AutoMovieEngineVector3.length(incoming);
  if (lengths <= AutoMovieEngineGrammarEpsilon) return 180;
  const cosine: number = Math.max(
    -1,
    Math.min(1, AutoMovieEngineVector3.dot(previous, incoming) / lengths),
  );
  return (Math.acos(cosine) * 180) / Math.PI;
}
