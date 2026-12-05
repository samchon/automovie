import {
  IAutoMovieVector3,
  type IAutoMovieGrammarCameraObservation,
  type IAutoMovieProjectToNdc,
} from "@automovie/interface";

import { AutoMovieEngineGrammarEpsilon } from "../../film/AutoMovieEngineGrammarEpsilon";
import { AutoMovieEngineProjection } from "../../film/AutoMovieEngineProjection";
import type { IScreenRelation } from "./IScreenRelation";
import { sign } from "./sign";

/**
 * Target offset from the subject; neutral when either depth is at or below
 * AutoMovieEngineGrammarEpsilon.
 */
export function relativeScreenDirection(
  camera: IAutoMovieGrammarCameraObservation,
  subject: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IScreenRelation {
  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
  const from: IAutoMovieProjectToNdc.IResult = AutoMovieEngineProjection.projectToNdc(
    camera,
    subject,
    halfY,
    camera.aspect,
  );
  const to: IAutoMovieProjectToNdc.IResult = AutoMovieEngineProjection.projectToNdc(
    camera,
    target,
    halfY,
    camera.aspect,
  );
  if (from.depth <= AutoMovieEngineGrammarEpsilon || to.depth <= AutoMovieEngineGrammarEpsilon)
    return { horizontal: 0, vertical: 0 };
  return {
    horizontal: sign(to.ndcX - from.ndcX),
    vertical: sign(to.ndcY - from.ndcY),
  };
}
