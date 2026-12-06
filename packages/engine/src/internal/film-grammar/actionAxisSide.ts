import {
  IAutoMovieVector3,
  type IAutoMovieGrammarSubjectObservation,
  type IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";

import type { ScreenSign } from "./ScreenSign";
import { sign } from "./sign";
import { subtract } from "../vectors/vector3";

/**
 * Which ground-plane side of the action axis the camera stands on.
 */
export function actionAxisSide(
  shot: IAutoMovieNormalizedGrammarShot,
  boundary: "start" | "end",
): ScreenSign {
  const first: IAutoMovieGrammarSubjectObservation = shot.subjectById.get(
    shot.actionAxis![0],
  )!;
  const second: IAutoMovieGrammarSubjectObservation = shot.subjectById.get(
    shot.actionAxis![1],
  )!;
  const axis: IAutoMovieVector3 = subtract(
    second[boundary],
    first[boundary],
  );
  const camera: IAutoMovieVector3 = subtract(
    shot.camera[boundary].position,
    first[boundary],
  );
  return sign(axis.x * camera.z - axis.z * camera.x);
}
