import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { HUMAN_REFERENCE_SAMPLING } from "../internal/model/HUMAN_REFERENCE_SAMPLING";
import { buildAuthoredPoseMatrix } from "./buildAuthoredPoseMatrix";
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
 */
export function createHumanCommissionedSubject(
  name: string,
  pose: HumanCaptureMatrixName,
  { shape, parameters }: IHumanCapturePerson,
  survey?: readonly IHumanCaptureSurveyRequest[],
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const prepared = await loadHumanCaptureSkin({
        revision: shape,
        parameters: bareHumanParameters(parameters),
        ...HUMAN_REFERENCE_SAMPLING,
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
