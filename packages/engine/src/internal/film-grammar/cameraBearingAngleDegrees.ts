import { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineGrammarEpsilon } from "../../film/AutoMovieEngineGrammarEpsilon";
import { subtract } from "../vectors/vector3";
import { length } from "../vectors/vector3";
import { dot } from "../vectors/vector3";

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
  const previous: IAutoMovieVector3 = subtract(
    previousCamera,
    previousSubject,
  );
  const incoming: IAutoMovieVector3 = subtract(
    incomingCamera,
    incomingSubject,
  );
  const lengths: number = length(previous) * length(incoming);
  if (lengths <= AutoMovieEngineGrammarEpsilon) return 180;
  const cosine: number = Math.max(
    -1,
    Math.min(1, dot(previous, incoming) / lengths),
  );
  return (Math.acos(cosine) * 180) / Math.PI;
}
