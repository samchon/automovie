import type {
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieImage,
  IAutoMoviePreparationHost,
} from "@automovie/interface";
import {
  AutoMovieRenderTextureCache,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

import type { IHumanTexturedSkin } from "../internal/skin-appearance/IHumanTexturedSkin";
import { prepareHumanTexturedSkin } from "../internal/skin-appearance/prepareHumanTexturedSkin";
import { buildPreparedPoseMatrix } from "./buildPreparedPoseMatrix";
import type { HumanCaptureMatrixName } from "./capture/HUMAN_CAPTURE_POSES";
import type { IHumanCaptureSurveyRequest } from "./capture/IHumanCaptureSurveyRequest";
import { simplifyHumanCartoonSkin } from "./capture/simplifyHumanCartoonSkin";

/**
 * Draw one prepared person with its authored skin, hair and lashes.
 *
 * Authored pigment or finish bakes the images the delivered figure carries.
 * Without either, the matrix paints the prepared surface alone. The scene owns
 * the uploaded textures and releases them when it is disposed.
 *
 * @param person Person shown in the capture.
 * @param pose Pose matrix to draw.
 * @param prepared Immutable prepared skin.
 * @param phase Receives the name of each stage as it starts, and how much of it is done.
 * @param author The person: appearance, pigmentation, and the body that `outfit` is cut to and that touches itself.
 * @param survey The pictures of the matrix `survey`.
 */
export async function buildAuthoredPoseMatrix(
  person: string,
  pose: HumanCaptureMatrixName,
  prepared: IAutoMovieHumanPreparedSkin,
  phase: (name: string, count?: IAutoMoviePreparationHost.IStageCount) => void,
  author: IAutoMovieHumanParameters,
  survey?: readonly IHumanCaptureSurveyRequest[],
): Promise<IAutoMovieRenderDrawScene> {
  if (author.pigmentation === undefined && author.appearance?.skin === undefined)
    return buildPreparedPoseMatrix(person, pose, prepared, phase, author, { ...(survey && { survey }) });

  phase("texture");
  const textured: IHumanTexturedSkin = prepareHumanTexturedSkin(
    prepared,
    pose === "outfit-cartoon" ? simplifyHumanCartoonSkin(author) : author,
  );
  const textures: AutoMovieRenderTextureCache = new AutoMovieRenderTextureCache(
    async (): Promise<never> => {
      throw new Error("An authored skin must carry its own images.");
    },
  );
  try {
    const images: readonly IAutoMovieImage[] = textured.model.images ?? [];
    await textures.prime(
      images.map(({ id }: IAutoMovieImage): string => id),
      images,
    );
    const scene: IAutoMovieRenderDrawScene = buildPreparedPoseMatrix(
      person, pose, prepared, phase, author,
      { ...(survey && { survey }), appearance: { textured, resolve: textures.resolveShared } },
    );
    return {
      ...scene,
      dispose(): void {
        try {
          scene.dispose();
        } finally {
          // Draw subjects retire synchronously. Report a failed asynchronous
          // texture retirement even after the scene itself has been freed.
          void textures.dispose().catch((error: unknown): void => console.error(error));
        }
      },
    };
  } catch (error) {
    await textures.dispose();
    throw error;
  }
}
