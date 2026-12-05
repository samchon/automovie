import type {
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieNormalizedGrammarShot,
  IAutoMovieProjectToNdc,
} from "@automovie/interface";

import { AutoMovieEngineGrammarEpsilon } from "../../film/AutoMovieEngineGrammarEpsilon";
import { AutoMovieEngineProjection } from "../../film/AutoMovieEngineProjection";
import type { ScreenSign } from "./ScreenSign";
import { sign } from "./sign";

/**
 * Horizontal screen motion of a subject from its first to its last frame.
 */
export function screenMotionDirection(
  shot: IAutoMovieNormalizedGrammarShot,
  subject: IAutoMovieGrammarSubjectObservation,
): ScreenSign {
  const startHalfY: number = Math.tan((shot.camera.start.fovY * Math.PI) / 360);
  const endHalfY: number = Math.tan((shot.camera.end.fovY * Math.PI) / 360);
  const start: IAutoMovieProjectToNdc.IResult = AutoMovieEngineProjection.projectToNdc(
    shot.camera.start,
    subject.start,
    startHalfY,
    shot.camera.start.aspect,
  );
  const end: IAutoMovieProjectToNdc.IResult = AutoMovieEngineProjection.projectToNdc(
    shot.camera.end,
    subject.end,
    endHalfY,
    shot.camera.end.aspect,
  );
  if (start.depth <= AutoMovieEngineGrammarEpsilon || end.depth <= AutoMovieEngineGrammarEpsilon) return 0;
  return sign(end.ndcX - start.ndcX);
}
