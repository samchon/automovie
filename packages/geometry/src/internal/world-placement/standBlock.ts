import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWorldBlock,
} from "@automovie/interface";

import { productionRuntimeModelId } from "../production-model/productionRuntimeModelId";
import { placementFinding } from "./placementFinding";

/** Stand one primitive solid on its base, with the model and node that show it. */
export function standBlock(
  input: IAutoMovieWorldBlock.IInput,
): IAutoMovieResult<IAutoMovieWorldBlock, IAutoMovieConstraintError, null> {
  const { id, base, shape, material } = input;
  const errors: IAutoMovieConstraintError[] = [];
  const half: IAutoMovieVector3 = halfExtents(shape);
  const centre: IAutoMovieVector3 = { x: base.x, y: base.y + half.y, z: base.z };
  const min: IAutoMovieVector3 = {
    x: centre.x - half.x,
    y: centre.y - half.y,
    z: centre.z - half.z,
  };
  const max: IAutoMovieVector3 = {
    x: centre.x + half.x,
    y: centre.y + half.y,
    z: centre.z + half.z,
  };
  for (const axis of ["x", "y", "z"] as const) {
    const span: number = max[axis] - min[axis];
    if (span <= 0 || span === Infinity)
      errors.push(placementFinding(
        "range", "$input.shape", span, `A positive representable size along ${axis} at the base`,
        `Block "${id}" has no size along ${axis} where it stands.`,
        "Give the shape positive sizes, and a base near enough to the origin for them.",
      ));
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      id,
      model: {
        id: productionRuntimeModelId(id),
        name: null,
        origin: "generated",
        parts: [
          {
            id: "primitive",
            name: "primitive",
            geometry: { type: "primitive", shape },
            material: material.id,
            attachedBone: null,
            transform: null,
          },
        ],
        skeleton: null,
        body: null,
        materials: [material],
        asset: null,
      },
      node: {
        id,
        model: productionRuntimeModelId(id),
        transform: {
          translation: centre,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        motion: null,
        pose: null,
      },
      bounds: { min, max },
    },
  };
}

/*
 * Half the size of the box around an upright solid, metres. Every solid is
 * centred on its origin.
 */
function halfExtents(
  shape: IAutoMovieWorldBlock.IInput["shape"],
): IAutoMovieVector3 {
  if (shape.type === "box")
    return { x: shape.width / 2, y: shape.height / 2, z: shape.depth / 2 };
  const { radius } = shape;
  const y: number =
    shape.type === "sphere"
      ? radius
      : shape.type === "capsule"
        ? shape.height / 2 + radius
        : shape.height / 2;
  return { x: radius, y, z: radius };
}
