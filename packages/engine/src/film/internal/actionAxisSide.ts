import type {
  IAutoMovieGrammarSubjectObservation,
  IAutoMovieNormalizedGrammarShot,
} from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { sign } from "./sign";
import type { ScreenSign } from "./ScreenSign";

/*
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
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    second[boundary],
    first[boundary],
  );
  const camera: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    shot.camera[boundary].position,
    first[boundary],
  );
  return sign(axis.x * camera.z - axis.z * camera.x);
}
