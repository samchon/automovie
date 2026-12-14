import type {
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePoseLayer,
  IAutoMovieTransform,
} from "@automovie/interface";

import { BONE_INDEX } from "../../skeleton-bones/BONE_INDEX";
import type { IAxisAccumulator } from "./IAxisAccumulator";
import { accumulateAxis } from "./accumulateAxis";
import { accumulatedAxis } from "./accumulatedAxis";

/**
 * Prepare the blend of a nonempty list of admitted same-skeleton clinical
 * poses by positive weights per non-null axis. Bone order follows first
 * appearance; root is the last owning layer's value, else the last non-null
 * root. The result does not clamp ROM.
 */
export function prepareBlendPoses(): (
  layers: IAutoMoviePoseLayer[],
) => IAutoMoviePose {
  return (layers: IAutoMoviePoseLayer[]): IAutoMoviePose => {
    if (layers.length === 0) throw new Error("blend poses must not be empty");

    const blended: (IAxisAccumulator | undefined)[] = [];
    const order: IAxisAccumulator[] = [];
    for (const layer of layers)
      for (const joint of layer.pose.joints) {
        const index: number = BONE_INDEX[joint.bone];
        let entry: IAxisAccumulator | undefined = blended[index];
        if (entry === undefined) {
          entry = {
            bone: joint.bone,
            flexion: { weight: 0, weighted: 0 },
            abduction: { weight: 0, weighted: 0 },
            twist: { weight: 0, weighted: 0 },
          };
          blended[index] = entry;
          order.push(entry);
        }
        accumulateAxis(entry.flexion, layer.weight, joint.flexion);
        accumulateAxis(entry.abduction, layer.weight, joint.abduction);
        accumulateAxis(entry.twist, layer.weight, joint.twist);
      }

    let root: IAutoMovieTransform | null = layers[0]!.pose.root;
    const owning: IAutoMoviePoseLayer[] = layers.filter(
      (layer: IAutoMoviePoseLayer): boolean => layer.ownsRoot === true,
    );
    if (owning.length > 0) root = owning[owning.length - 1]!.pose.root;
    else
      for (const layer of layers)
        if (layer.pose.root !== null) root = layer.pose.root;

    return {
      skeleton: layers[0]!.pose.skeleton,
      root,
      joints: order.map(
        (entry: IAxisAccumulator): IAutoMovieJointPose => ({
          bone: entry.bone,
          flexion: accumulatedAxis(entry.flexion),
          abduction: accumulatedAxis(entry.abduction),
          twist: accumulatedAxis(entry.twist),
        }),
      ),
    };
  };
}
