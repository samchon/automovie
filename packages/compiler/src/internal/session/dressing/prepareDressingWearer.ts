import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometryRigPoseOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRigPose,
} from "@automovie/interface";

import type { IWorkspaceContext } from "../../records/IWorkspaceContext";
import { RESERVE_COPY } from "../../records/RESERVE_COPY";
import type { IDressingWearer } from "./IDressingWearer";

/**
 * Prepare to hang the clothes of a wearer on its skin, so that both follow one rig.
 *
 * @param model The skin that is drawn.
 * @param positions Where its vertices lay while it was dressed.
 * @param stance The pose in which it was dressed.
 * @param carrier Part with the ordered rows of the skin.
 * @param indices Full contact faces when some triangles draw with other materials.
 * @returns `null` where the model has no skin on a rig, so that nothing carries the clothes.
 */
export function prepareDressingWearer(
  model: IAutoMovieModel,
  positions: ArrayLike<number>,
  stance: readonly IAutoMovieRigPose.IValue[] = [],
  carrier: string = "body",
  indices?: ArrayLike<number>,
  context?: IWorkspaceContext,
): IDressingWearer | null {
  const skin: IAutoMovieMesh | undefined = model.parts.flatMap(
    ({ id, geometry }) =>
      id === carrier && geometry.type === "mesh" ? [geometry.mesh] : [],
  )[0];
  if (!model.rig || !skin?.skin || skin.positions.length !== positions.length)
    return null;
  let support = skin;
  if (indices && indices.length !== skin.indices?.length) {
    // The skin reader treats contact rows as immutable for this drawing.
    if (indices instanceof Uint32Array) support = { ...skin, indices };
    else {
      const adopt = context?.[RESERVE_COPY]?.(indices.length * Uint32Array.BYTES_PER_ELEMENT);
      const rows = Uint32Array.from(indices);
      adopt?.(rows.buffer);
      support = { ...skin, indices: rows };
    }
  }
  if (!stance.length)
    return { model, hang: AutoMovieGeometrySkinning.prepareHanging(support) };
  const poser: AutoMovieGeometryRigPoseOperations.IPreparedRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(model.rig);
  const { frames } = poser.inspect({ root: null, values: stance }).place();
  return {
    model,
    hang: AutoMovieGeometrySkinning.prepareHanging(support, {
      rest: AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.rest.frames),
      bones: AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames),
      positions,
    }),
  };
}
