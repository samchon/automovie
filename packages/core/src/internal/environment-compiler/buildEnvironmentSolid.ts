import type {
  AutoMovieAcousticMaterial,
  IAutoMovieEnvironmentFinish,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { paintModelPart } from "../model-compiler/paintModelPart";
import { MODEL_ACOUSTIC } from "../model-compiler/properties/MODEL_ACOUSTIC";

/**
 * A still model of what the compiler builds itself, in one finish.
 *
 * @param id The model's id.
 * @param name Its readable name.
 * @param finish Its admitted look and substance.
 * @param parts Its pieces; one without a transform lies in the model's frame.
 */
export function buildEnvironmentSolid(
  id: string,
  name: string,
  finish: IAutoMovieEnvironmentFinish,
  parts: readonly Pick<IAutoMovieModelPart, "id" | "geometry" | "transform">[],
): IAutoMovieModel {
  const material: IAutoMovieMaterial = paintModelPart(finish);
  const acoustic: AutoMovieAcousticMaterial | null =
    finish.material === undefined ? null : MODEL_ACOUSTIC[finish.material];
  return {
    id,
    name,
    origin: "generated",
    parts: parts.map(
      ({ id: part, geometry, transform }): IAutoMovieModelPart => ({
        id: part,
        name: null,
        geometry,
        material: material.id,
        attachedBone: null,
        transform,
      }),
    ),
    skeleton: null,
    body: null,
    materials: [material],
    ...(acoustic === null ? {} : { acoustic }),
    asset: null,
  };
}
