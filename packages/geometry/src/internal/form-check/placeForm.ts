import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { placeModelPartMesh } from "../model-rest-geometry/placeModelPartMesh";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import type { IFormPart } from "./IFormPart";

/** Validate and place every part, even when no shape field was given. */
export function placeForm(model: IAutoMovieModel): IFormPart[] {
  const matrices: Map<IAutoMovieModelPart, number[] | null> =
    modelPartMatrices(model);
  return model.parts.map(
    (part: IAutoMovieModelPart): IFormPart => ({
      id: part.id,
      mesh: placeModelPartMesh(
        realizeGeometry(part.geometry).mesh,
        matrices.get(part) ?? null,
        `form part "${part.id}"`,
      ),
    }),
  );
}
