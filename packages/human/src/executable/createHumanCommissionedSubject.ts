import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { HUMAN_REFERENCE_SAMPLING } from "../internal/model/HUMAN_REFERENCE_SAMPLING";
import { buildAuthoredPoseMatrix } from "./buildAuthoredPoseMatrix";
import type { HUMAN_CAPTURE_POSES } from "./capture/HUMAN_CAPTURE_POSES";
import type { IHumanCapturePerson } from "./capture/IHumanCapturePerson";
import { bareHumanParameters } from "./capture/bareHumanParameters";
import { loadHumanCaptureSkin } from "./capture/loadHumanCaptureSkin";

/**
 * Delay a commissioned skin until the draw host selects it. Every pose shares
 * one prepared archive, except that the pre-contact survey disables contact
 * projection. The archive belongs to the person's shape, so an edit of skin
 * finish, hair, brows or lashes prepares no skin again.
 */
export function createHumanCommissionedSubject(
  name: string,
  pose: (typeof HUMAN_CAPTURE_POSES)[number],
  { shape, parameters, drawn }: IHumanCapturePerson,
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const start: number = performance.now();
      const prepared = await loadHumanCaptureSkin({
        revision: shape,
        parameters: bareHumanParameters(parameters),
        drawn,
        ...HUMAN_REFERENCE_SAMPLING,
        contact: pose !== "contact-matrix-before",
      }, { entry: "src/executable/prepareHumanSkinArchive.ts" });
      return buildAuthoredPoseMatrix(
        name,
        pose,
        prepared,
        (phase: string): void => console.info("human.skin.stage " + JSON.stringify({
          phase, subjectElapsedMs: performance.now() - start,
        })),
        parameters,
      );
    },
  };
}
