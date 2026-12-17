import type { IAutoMovieHumanParameters } from "@automovie/interface";
import {
  AutoMovieRenderTextureCache,
  type IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { AutoMovieHumanBodyLaw } from "../generation/anatomy/AutoMovieHumanBodyLaw";
import { prepareHumanTexturedSkin } from "../internal/skin-appearance/prepareHumanTexturedSkin";
import { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import { buildPreparedPoseMatrix } from "./buildPreparedPoseMatrix";

/**
 * Delay the commissioned master until the draw host selects it. The dressed
 * report uses the delivered skin, including restored surface addresses.
 */
export function createHumanDressedSubject(
  parameters: Readonly<IAutoMovieHumanParameters>,
): IAutoMovieRenderDrawSubject {
  return {
    create: async () => {
      const body = AutoMovieHumanBodyLaw.define(parameters);
      if (!body.success)
        throw new Error("Invalid capture body.", { cause: body.errors });
      const skin = AutoMovieHumanPreparedSkin;
      const { mesh, frames, options } = skin.bodyInputs(body.value, "master");
      const identity = skin.identity(mesh, frames, options);
      const bytes = skin.encode(skin.prepare(mesh, frames, options), identity, 15 * 1024 ** 2);
      const restored = skin.decode(bytes, identity, bytes.length);
      const phase = (name: string): void => console.info(name);
      if (
        parameters.pigmentation === undefined && parameters.appearance?.skin === undefined
      )
        return buildPreparedPoseMatrix("human", "dressed", restored, phase, undefined, parameters);

      const textured = prepareHumanTexturedSkin(restored, parameters);
      const textures = new AutoMovieRenderTextureCache(async () => {
        throw new Error("A commissioned skin must carry its own images.");
      });
      try {
        const images = textured.model.images ?? [];
        await textures.prime(images.map(({ id }) => id), images);
        const scene = buildPreparedPoseMatrix(
          "human", "dressed", restored, phase, undefined, parameters,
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
              void textures.dispose().catch((error: unknown) => console.error(error));
            }
          },
        };
      } catch (error) {
        await textures.dispose();
        throw error;
      }
    },
  };
}
