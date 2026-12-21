import type { IAutoMovieHumanParameters } from "@automovie/interface";
import {
  AutoMovieRenderTextureCache,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { AutoMovieHumanBodyLaw } from "../generation/anatomy/AutoMovieHumanBodyLaw";
import { prepareHumanTexturedSkin } from "../internal/skin-appearance/prepareHumanTexturedSkin";
import { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import { buildPreparedPoseMatrix } from "./buildPreparedPoseMatrix";

/**
 * Delay a commissioned master until the draw host selects it. Every pose
 * draws the delivered skin, including restored surface addresses, and logs
 * the archive's bytes against the delivery limit it is encoded under.
 */
export function createHumanCommissionedSubject(
  person: string,
  pose: "dressed" | "hair-matrix" | "lash-matrix" | "blink-matrix",
  parameters: Readonly<IAutoMovieHumanParameters>,
): IAutoMovieRenderDrawSubject {
  return {
    create: async (): Promise<IAutoMovieRenderDrawScene> => {
      const body = AutoMovieHumanBodyLaw.define(parameters);
      if (!body.success)
        throw new Error("Invalid capture body.", { cause: body.errors });
      const skin = AutoMovieHumanPreparedSkin;
      const { mesh, frames, options } = skin.bodyInputs(body.value, "master");
      const identity = skin.identity(mesh, frames, options);
      const limit: number = 15 * 1024 ** 2;
      const bytes = skin.encode(skin.prepare(mesh, frames, options), identity, limit);
      console.info("human.skin.stage " + JSON.stringify({
        phase: "delivery", bytes: bytes.length, limit,
      }));
      const restored = skin.decode(bytes, identity, bytes.length);
      const phase = (name: string): void => console.info(name);
      const construction = { bitragionMm: frames.get("head")!.origin };
      if (
        parameters.pigmentation === undefined && parameters.appearance?.skin === undefined
      )
        return buildPreparedPoseMatrix(person, pose, restored, phase, construction, parameters);

      const textured = prepareHumanTexturedSkin(restored, parameters);
      const textures = new AutoMovieRenderTextureCache(async () => {
        throw new Error("A commissioned skin must carry its own images.");
      });
      try {
        const images = textured.model.images ?? [];
        await textures.prime(images.map(({ id }) => id), images);
        const scene = buildPreparedPoseMatrix(
          person, pose, restored, phase, construction, parameters,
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
