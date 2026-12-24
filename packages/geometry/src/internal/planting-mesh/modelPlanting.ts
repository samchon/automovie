import type {
  IAutoMovieGeometryError,
  IAutoMovieMaterial,
  IAutoMovieModelPart,
  IAutoMovieModelPlanting,
  IAutoMoviePlantingMeshPlan,
  IAutoMovieResult,
} from "@automovie/interface";

import { meshPlanting } from "./meshPlanting";

/**
 * Make a model of one level of a grown plant, so whatever draws, instances or
 * exports a model does so with a plant.
 *
 * A part without a triangle, such as the fruit of a plant that bears none, is not
 * in the model.
 */
export function modelPlanting(
  props: IAutoMovieModelPlanting.IProps,
): IAutoMovieResult<IAutoMovieModelPlanting.IResult, IAutoMovieGeometryError, null> {
  const drawn = meshPlanting(props);
  if (!drawn.success) return drawn;
  const { plan, meshes } = drawn.value;
  const materials: Map<string, IAutoMovieMaterial> = new Map();
  const parts: IAutoMovieModelPart[] = plan.parts.flatMap(
    (
      { id, triangles }: IAutoMoviePlantingMeshPlan.IPart,
      index: number,
    ): IAutoMovieModelPart[] => {
      if (triangles === 0) return [];
      const material: IAutoMovieMaterial | undefined = props.materials?.[id];
      if (material !== undefined) materials.set(material.id, material);
      return [{
        id,
        name: null,
        geometry: { type: "mesh", mesh: meshes[index]! },
        material: material?.id ?? null,
        attachedBone: null,
        transform: null,
      }];
    },
  );
  return {
    success: true,
    value: {
      plan,
      model: {
        id: props.id,
        name: null,
        origin: "generated",
        asset: null,
        materials: [...materials.values()],
        body: null,
        parts,
        skeleton: null,
      },
    },
  };
}
