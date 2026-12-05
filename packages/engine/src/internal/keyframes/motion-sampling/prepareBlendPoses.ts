import {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieTransform,
  type IAutoMoviePoseLayer,
} from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";

/** One bone's summed layers, per axis. */
interface IAxisAccumulator {
  bone: AutoMovieHumanoidBone;
  flexion: IAxisSum;
  abduction: IAxisSum;
  twist: IAxisSum;
}

interface IAxisSum {
  /**
   * Summed weight of the layers that set the axis (non-null).
   */
  weight: number;
  /**
   * Summed weight×value of those layers.
   */
  weighted: number;
}

/** Add one layer's value of an axis to its sum. */
function accumulate(sum: IAxisSum, weight: number, value: number | null): void {
  if (value === null) return;
  sum.weight += weight;
  sum.weighted += weight * value;
}

/** The blended value of an axis, null where no layer sets it. */
function accumulated(sum: IAxisSum): number | null {
  return sum.weight > 0 ? sum.weighted / sum.weight : null;
}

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
        const index: number = AutoMovieEngineBoneIndex[joint.bone];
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
        accumulate(entry.flexion, layer.weight, joint.flexion);
        accumulate(entry.abduction, layer.weight, joint.abduction);
        accumulate(entry.twist, layer.weight, joint.twist);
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
          flexion: accumulated(entry.flexion),
          abduction: accumulated(entry.abduction),
          twist: accumulated(entry.twist),
        }),
      ),
    };
  };
}
