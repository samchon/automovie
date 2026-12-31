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
  const geometry = model.parts.find((part) => part.id === carrier && part.geometry.type === "mesh")?.geometry;
  const rig = model.rig;
  if (!rig || geometry?.type !== "mesh" || !geometry.mesh.skin || geometry.mesh.positions.length !== positions.length)
    return null;
  const skin: IAutoMovieMesh = geometry.mesh;
  // An empty dressing still publishes and validates its carrier, but needs
  // no nearest-surface index, contact copy or inverse stance.
  let hang: IDressingWearer["hang"] | undefined;
  return {
    model,
    hang(mesh, anchor) {
      hang ??= prepare();
      return hang(mesh, anchor);
    },
  };

  function prepare(): IDressingWearer["hang"] {
    let support = skin;
    // Face count alone does not identify the contact triangulation.
    if (indices && indices !== skin.indices) {
      if (indices instanceof Uint32Array || Array.isArray(indices)) support = { ...skin, indices };
      else {
        const adopt = context?.[RESERVE_COPY]?.(indices.length * Uint32Array.BYTES_PER_ELEMENT);
        const rows = Uint32Array.from(indices);
        adopt?.(rows.buffer);
        support = { ...skin, indices: rows };
      }
    }
    if (!stance.length) return AutoMovieGeometrySkinning.prepareHanging(support);
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig!);
    const { frames } = poser.inspect({ root: null, values: stance }).place();
    return AutoMovieGeometrySkinning.prepareHanging(support, {
      rest: AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, poser.rest.frames),
      bones: AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames),
      positions,
    });
  }
}
