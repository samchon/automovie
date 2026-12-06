import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import { DISPLAY_ROW_LANES } from "./DISPLAY_ROW_LANES";
import type { IDisplayRows } from "./IDisplayRows";
import { displayRowBase } from "./displayRowBase";

/**
 * Prepare the writer of one instant's rows from bones resolved under an
 * identity root, so each part's row is its model-space joint frame, as
 * ozz-animation's `LocalToModelJob` (744eb9d,
 * `src/animation/runtime/local_to_model_job.cc`) writes model-space transforms
 * with the root kept apart.
 *
 * Each part's bone index is read once here; a write only copies.
 *
 * @param rows The performer's rows, written in place.
 * @returns The writer of an instant from its root frame, the body's
 *   compression in metres and the resolved bones by fixed bone index; it
 *   copies the values as they are and refuses a displayed part the bones do
 *   not resolve.
 */
export function prepareWriteDisplayRows(
  rows: IDisplayRows,
): (
  frame: number,
  sample: number,
  root: IAutoMovieRigidTransform,
  compression: number,
  bones: IAutoMovieResolvedBones,
) => void {
  const order: readonly AutoMovieHumanoidBone[] = rows.order;
  const sources: Int32Array = Int32Array.from(
    order,
    (part: AutoMovieHumanoidBone): number => BONE_INDEX[part],
  );
  const values: Float64Array = rows.values;
  return (frame, sample, root, compression, bones): void => {
    const base: number = displayRowBase(rows, frame, sample, 0);
    values[base] = root.position.x;
    values[base + 1] = root.position.y;
    values[base + 2] = root.position.z;
    values[base + 3] = compression;
    values[base + 4] = root.rotation.x;
    values[base + 5] = root.rotation.y;
    values[base + 6] = root.rotation.z;
    values[base + 7] = root.rotation.w;
    for (let part: number = 0; part < sources.length; ++part) {
      const bone: IAutoMovieResolvedBone | undefined = bones[sources[part]!];
      if (bone === undefined)
        throw new Error(`Displayed part "${order[part]}" is not resolved.`);
      const at: number = base + (part + 1) * DISPLAY_ROW_LANES;
      values[at] = bone.worldPosition.x;
      values[at + 1] = bone.worldPosition.y;
      values[at + 2] = bone.worldPosition.z;
      values[at + 3] = 0;
      values[at + 4] = bone.worldRotation.x;
      values[at + 5] = bone.worldRotation.y;
      values[at + 6] = bone.worldRotation.z;
      values[at + 7] = bone.worldRotation.w;
    }
  };
}
