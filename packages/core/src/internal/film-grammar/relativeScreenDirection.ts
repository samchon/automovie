import {
  IAutoMovieVector3,
  type IAutoMovieGrammarCameraObservation,
  type IAutoMovieProjectToNdc,
} from "@automovie/interface";

import { AutoMovieCoreGrammarEpsilon } from "../../film/grammar/AutoMovieCoreGrammarEpsilon";
import { projectToNdc } from "../camera-projection/projectToNdc";
import type { IScreenRelation } from "./IScreenRelation";
import { sign } from "./sign";

/**
 * Target offset from the subject; neutral when either depth is at or below
 * AutoMovieCoreGrammarEpsilon.
 */
export function relativeScreenDirection(
  camera: IAutoMovieGrammarCameraObservation,
  subject: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IScreenRelation {
  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
  const from: IAutoMovieProjectToNdc.IResult = projectToNdc(
    camera,
    subject,
    halfY,
    camera.aspect,
  );
  const to: IAutoMovieProjectToNdc.IResult = projectToNdc(
    camera,
    target,
    halfY,
    camera.aspect,
  );
  if (
    from.depth <= AutoMovieCoreGrammarEpsilon ||
    to.depth <= AutoMovieCoreGrammarEpsilon
  )
    return { horizontal: 0, vertical: 0 };
  return {
    horizontal: sign(to.ndcX - from.ndcX),
    vertical: sign(to.ndcY - from.ndcY),
  };
}
