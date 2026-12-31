import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { materialSound } from "../physical-material/materialSound";
import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { environmentMaterial } from "./environmentMaterial";

/** Give built forms of one finish as a model and as the solids that things meet. */
export function environmentSolid(
  id: string, finish: IAutoMovieEnvironmentFinish, forms: readonly IModelForm[], frame: IAutoMovieRigidTransform,
): { scene: IAutoMovieModel; shapes: IAutoMoviePhysicalShape[]; forms: readonly IModelForm[] } {
  const parts: IAutoMovieModelPart[] = [];
  const shapes: IAutoMoviePhysicalShape[] = [];
  for (const [index, form] of forms.entries()) {
    const name: string = String(index);
    const transform = compose(of(frame.position, frame.rotation), form.frame);
    parts.push({
      id: name,
      name,
      material: id,
      geometry: form.geometry,
      transform,
      attachedBone: null,
    });
    shapes.push({
      ...form.solid!,
      id: name,
      transform: {
        position: transform.translation,
        rotation: transform.rotation,
      },
    });
  }
  return {
    forms,
    shapes,
    scene: {
      id,
      name: id,
      origin: "generated",
      parts,
      materials: [environmentMaterial(id, finish)],
      acoustic: materialSound(finish.material),
      asset: null,
      body: null,
    },
  };
}
