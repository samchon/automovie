import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieImage,
} from "@automovie/interface";
import {
  AutoMovieRenderTextureCache,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

import type { IHumanTexturedSkin } from "../internal/skin-appearance/IHumanTexturedSkin";
import { prepareHumanTexturedSkin } from "../internal/skin-appearance/prepareHumanTexturedSkin";
import { buildPreparedPoseMatrix } from "./buildPreparedPoseMatrix";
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
 * @param phase Receives the name of each stage as it starts.
 * @param author Authored appearance and pigmentation, and the body that `outfit` is cut to.
 * @param construction Bitragion origin the action views aim at.
 */
export async function buildAuthoredPoseMatrix(
  person: string,
  pose: string,
  prepared: IAutoMovieHumanPreparedSkin,
  phase: (name: string) => void,
  author: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation"> & Partial<Pick<IAutoMovieHumanParameters, "body">>,
  construction?: { readonly bitragionMm?: AutoMovieVector3Tuple },
): Promise<IAutoMovieRenderDrawScene> {
  if (author.pigmentation === undefined && author.appearance?.skin === undefined)
    return buildPreparedPoseMatrix(person, pose, prepared, phase, construction, author);

  const start: number = performance.now();
  const textured: IHumanTexturedSkin = prepareHumanTexturedSkin(
    prepared,
    pose === "outfit-cartoon" ? simplifyHumanCartoonSkin(author) : author,
  );
  console.info("human.skin.stage " + JSON.stringify({
    phase: "texture", milliseconds: performance.now() - start,
  }));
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
      person, pose, prepared, phase, construction, author,
      { textured, resolve: textures.resolveShared },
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
