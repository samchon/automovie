import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModelPart,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";

/** Draw a skin of a model in model space, as the parts that it is bound to carry it. */
export function posedSkin(
  skinned: IAutoMovieModelPart,
): (posed: readonly IAutoMovieModelPart[]) => IAutoMovieMesh {
  assert.ok(skinned.geometry.type === "mesh", skinned.id);
  const { skin: bound, ...drawn } = skinned.geometry.mesh;
  assert.ok(bound?.binds && drawn.indices, skinned.id);
  const { binds, ...skin } = bound;
  const deform = AutoMovieGeometrySkinning.prepareSkinMesh(
    { ...drawn, skin }, skin.joints.map((id, i) => frame(id, binds[i]!)),
  );
  return (posed) => {
    const places = new Map(posed.map(({ id, transform }) => [id, transform]));
    return { ...drawn, skin: null, normals: null, positions:deform(skin.joints.map((id) => frame(id, places.get(id)!))) };
  };
}

/** A skin binds to independently placed parts in model space. */
function frame(bone: string, transform: IAutoMovieTransform): IAutoMovieResolvedBone {
  const { scale, translation, rotation } = transform;
  assert.deepEqual(scale, { x: 1, y: 1, z: 1 });
  return { bone, localRotation: rotation, worldPosition: translation, worldRotation: rotation };
}
