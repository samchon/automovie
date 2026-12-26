import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { buildAuthoredPoseMatrix } from "./buildAuthoredPoseMatrix";
import { HUMAN_CAPTURE_ADULT_AGE } from "./capture/HUMAN_CAPTURE_ADULT_AGE";
import type { HumanCaptureMatrixName } from "./capture/HUMAN_CAPTURE_POSES";
import type { IHumanCapturePerson } from "./capture/IHumanCapturePerson";
import type { IHumanCaptureSurveyRequest } from "./capture/IHumanCaptureSurveyRequest";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { loadHumanCaptureSkin } from "./capture/loadHumanCaptureSkin";
import { tellHumanSkinStage } from "./capture/tellHumanSkinStage";

/**
 * Delay a commissioned skin until the draw host selects it. Every pose shares
 * one prepared archive, except that the pre-contact survey disables contact
 * projection. The archive belongs to the person's shape, so an edit of skin
 * finish, hair, brows or lashes prepares no skin again.
 *
 * Only adults are drawn. In every matrix a person under `HUMAN_CAPTURE_ADULT_AGE`
 * is refused before the skin is loaded, and so is one of unknown age.
 */
export function createHumanCommissionedSubject(
  name: string,
  pose: HumanCaptureMatrixName,
  { shape, parameters, adult = false }: IHumanCapturePerson,
  survey?: readonly IHumanCaptureSurveyRequest[],
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const age: number | undefined = parameters.body.ageYears;
      if (age === undefined ? !adult : age < HUMAN_CAPTURE_ADULT_AGE)
        throw new Error(`${name} is not drawn: ${age === undefined ? "no age is stated" : `the stated age is ${age}`}, ` +
          `and a picture needs an age of at least ${HUMAN_CAPTURE_ADULT_AGE}.`);
      const prepared = await loadHumanCaptureSkin({
        revision: shape,
        parameters: bareHumanParameters(parameters),
        contact: pose !== "contact-matrix-before",
      }, { entry: "src/executable/prepareHumanSkinArchive.ts" });
      return buildAuthoredPoseMatrix(
        name,
        pose,
        prepared,
        (stage, count): void => tellHumanSkinStage(name, stage, count),
        parameters,
        survey,
      );
    },
  };
}
