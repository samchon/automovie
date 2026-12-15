import type {
  AutoMovieHumanoidBone,
  IAutoMoviePoseKeypoint,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieCoreDefaultKeypointBones } from "../../film/composition/AutoMovieCoreDefaultKeypointBones";
import type { AutoMovieCoreProjection } from "../../film/camera/AutoMovieCoreProjection";
import { transformPoint } from "../matrix/matrix4";
import { BONE_INDEX } from "../skeleton-bones/BONE_INDEX";
import type { IKeypointSlot } from "./IKeypointSlot";

export function prepareKeypointProjection(
  demand: AutoMovieCoreProjection.IKeypointDemand,
  world?: readonly number[],
): (
  bones: IAutoMovieResolvedBones,
  camera: AutoMovieCoreProjection.IPoseKeypointCamera,
) => IAutoMoviePoseKeypoint[] {
  const joints: readonly AutoMovieHumanoidBone[] =
    demand.joints ?? AutoMovieCoreDefaultKeypointBones;
  const first: (number | undefined)[] = [];
  let repeated: boolean = false;
  const requested: IKeypointSlot[] = joints.map(
    (bone: AutoMovieHumanoidBone, index: number): IKeypointSlot => {
      const slot: number = BONE_INDEX[bone];
      const original: number | undefined = first[slot];
      first[slot] ??= index;
      repeated ||= original !== undefined;
      return { bone, slot, original };
    },
  );
  return (bones, camera): IAutoMoviePoseKeypoint[] => {
    const result: IAutoMoviePoseKeypoint[] = [];
    let present: number = 0;
    for (let i: number = 0; i < requested.length; ++i) {
      const { bone, slot, original } = requested[i]!;
      if (original === undefined) {
        const resolved: IAutoMovieResolvedBone | undefined = bones[slot];
        if (resolved === undefined) continue;
        result[repeated ? i : present] = camera.keypoint(
          bone,
          world === undefined
            ? resolved.worldPosition
            : transformPoint(
                world,
                resolved.worldPosition,
              ),
        );
      } else {
        const point: IAutoMoviePoseKeypoint | undefined = result[original];
        if (point === undefined) continue;
        result[i] = { ...point };
      }
      ++present;
    }
    // Repeats refer to request positions until all points have been read.
    if (repeated && present !== result.length) {
      let write: number = 0;
      for (let i: number = 0; i < result.length; ++i) {
        const point: IAutoMoviePoseKeypoint | undefined = result[i];
        if (point !== undefined) result[write++] = point;
      }
      result.length = present;
    }
    return result;
  };
}
