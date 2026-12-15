import type {
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { IStagedRoundLookup } from "./IStagedRoundLookup";
import type { IStagedRoundShape } from "./IStagedRoundShape";

export function stagedRound(
  lookup: IStagedRoundLookup,
  id: string,
  launching: boolean,
): IStagedRoundShape {
  const node: IAutoMovieSceneNode | undefined = lookup.node(id);
  const model: IAutoMovieModel | undefined = lookup.model(node?.model);
  const part: IAutoMovieModelPart | undefined =
    model?.parts.length === 1 ? model.parts[0] : undefined;
  if (
    node === undefined ||
    node.motion !== null ||
    node.pose !== null ||
    lookup.mounted(id) ||
    model?.skeleton !== null ||
    model.entity !== undefined ||
    part?.geometry.type !== "primitive" ||
    part.attachedBone !== null ||
    part.transform !== null ||
    !(part.geometry.shape.type === "sphere" ||
      (!launching && part.geometry.shape.type === "capsule"))
  )
    throw new TypeError(`Ball flight requires a staged round prop for ${id}.`);
  const transform: IAutoMovieTransform = node.transform;
  const scale: number = transform.scale.x;
  const primitive = part.geometry.shape;
  const radius: number = scale * primitive.radius;
  const halfLength: number =
    primitive.type === "capsule" ? scale * (primitive.height / 2) : 0;
  // The scaled extents can overflow.
  if (
    scale !== transform.scale.y ||
    scale !== transform.scale.z ||
    radius <= 0 ||
    radius === Infinity ||
    halfLength < 0 ||
    halfLength === Infinity
  )
    throw new RangeError(`Ball flight requires a finite uniform round prop scale for ${id}.`);
  const base = {
    id,
    material: part.material ?? "default",
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieCoreQuaternion.identity(),
    },
    radius,
  };
  return {
    model,
    shape:
      primitive.type === "sphere"
        ? { ...base, kind: "sphere" }
        : { ...base, kind: "capsule", halfLength },
    pose: {
      position: { ...transform.translation },
      rotation: { ...transform.rotation },
    },
  };
}
