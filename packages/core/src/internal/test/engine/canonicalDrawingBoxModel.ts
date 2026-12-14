import {
  IAutoMovieModel,
  type IAutoMoviePrimitiveShape,
} from "@automovie/interface";

import { canonicalDrawingMaterial as drawingMaterial } from "./canonicalDrawingMaterial";

/** One unskinned primitive part bound to the caller's shape and material id. */
export function canonicalDrawingBoxModel(props: {
  id: string;
  shape: IAutoMoviePrimitiveShape;
  material: string;
}): IAutoMovieModel {
  return {
    id: props.id,
    name: null,
    origin: "generated",
    parts: [
      {
        id: `${props.id}-body`,
        name: null,
        geometry: { type: "primitive", shape: props.shape },
        material: props.material,
        attachedBone: null,
        transform: null,
      },
    ],
    skeleton: null,
    body: null,
    materials: [drawingMaterial(props.material)],
    asset: null,
  };
}
