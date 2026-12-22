import type { IAutoMovieHumanParameters } from "@automovie/interface";
import type {
  IAutoMovieRenderDrawScene,
  IAutoMovieRenderDrawSubject,
} from "@automovie/render";

import { AutoMovieHumanBodyLaw } from "../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanPreparedSkin } from "../skeleton/skin/AutoMovieHumanPreparedSkin";
import { buildAuthoredPoseMatrix } from "./buildAuthoredPoseMatrix";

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
      return buildAuthoredPoseMatrix(
        person,
        pose,
        skin.decode(bytes, identity, bytes.length),
        (name: string): void => console.info(name),
        parameters,
        { bitragionMm: frames.get("head")!.origin },
      );
    },
  };
}
