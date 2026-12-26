import type {
  AutoMovieViseme,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureFigure } from "./IHumanCaptureFigure";
import type { IHumanCaptureShot } from "./IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "./IHumanCaptureSurveyScene";
import { buildHumanCaptureSurvey } from "./buildHumanCaptureSurvey";
import { faceHumanCaptureAction } from "./faceHumanCaptureAction";
import { listHumanCaptureShots } from "./listHumanCaptureShots";
import { HUMAN_CAPTURE_VISEMES } from "./viseme/HUMAN_CAPTURE_VISEMES";
import { expressHumanCaptureSounds } from "./viseme/expressHumanCaptureSounds";
import { listHumanPhraseActions } from "./viseme/listHumanPhraseActions";
import { prepareHumanCapturePhrase } from "./viseme/prepareHumanCapturePhrase";
import { prepareHumanVisemeInspection } from "./viseme/prepareHumanVisemeInspection";

/**
 * Draw each sound of speech alone, the widest opening of the jaw and a spoken phrase (#5092).
 *
 * The picture of a sound from the front records the distances between the tongue, the teeth and
 * the lips. The phrase plays at its own rate through each camera.
 */
export function buildHumanCaptureVisemeMatrix(figure: IHumanCaptureFigure): IHumanCaptureSurveyScene {
  const { person, prepared, dispose }: IHumanCaptureFigure = figure;
  const sounds: ReadonlyMap<IHumanCaptureAction, AutoMovieViseme> = new Map(HUMAN_CAPTURE_VISEMES.map((sound) =>
    [faceHumanCaptureAction(sound, expressHumanCaptureSounds({ [sound]: 1 })), sound]));
  const opening: IHumanCaptureAction = {
    name: "maximum opening",
    pose: { root: null, values: [{ coordinate: { of: "jaw", axis: "flexion" }, value: prepared.jaw.flexionLimit }] },
  };
  const phrase: ReturnType<typeof prepareHumanCapturePhrase> = prepareHumanCapturePhrase();
  const line: IHumanCaptureAction[] = listHumanPhraseActions(phrase, "phrase");
  const from: readonly string[] = ["front", "front-right", "right", "front-below"];
  const survey: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, listHumanCaptureShots([
    { actions: [...sounds.keys(), opening], of: ["mouth"], from },
    { actions: line, of: ["mouth"], from, clip: true },
    { actions: line, of: ["body"], from: ["front"], clip: true },
  ]), { fps: phrase.fps });
  let inspection: ReturnType<typeof prepareHumanVisemeInspection> | undefined;
  return {
    ...survey,
    inspectPlaced: (sample: IAutoMovieRenderDrawScene.IPlacedSample): IAutoMovieInspectionDiagnostics => {
      const { action, view }: IHumanCaptureShot = survey.shown();
      const sound: AutoMovieViseme | undefined = view.name === "front" ? sounds.get(action) : undefined;
      const findings: IAutoMovieInspectionDiagnostics.IFinding[] = sound === undefined
        ? []
        : (inspection ??= prepareHumanVisemeInspection(prepared)).measure(sound);
      return {
        scope: `${person}@viseme-matrix`,
        time: sample.time,
        findings,
        coverage: findings.map(({ check, key, code, message }): IAutoMovieInspectionDiagnostics.ICoverage =>
          code === "viseme.lips.unavailable"
            ? { check, key, required: true, success: false, type: "unsupported", code: "no-lip-rims", reason: message }
            : { check, key, required: true, success: true }),
      };
    },
    dispose: (): void => {
      inspection?.dispose();
      dispose();
    },
  };
}
