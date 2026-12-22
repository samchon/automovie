import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import type { IFloorPosture } from "./IFloorPosture";
import type { IFloorStage } from "./IFloorStage";

const AXES = ["flexion", "abduction", "twist"] as const;

/**
 * Join the postures of neighbouring stages.
 *
 * @param props.joints The joints on entry.
 * @returns The posture at a share of the way from stage `k` to the next one.
 */
export function prepareFloorPostures(props: {
  skeleton: string;
  resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones;
  joints: readonly IAutoMovieJointPose[];
  stages: readonly IFloorStage[];
}): (k: number, share: number) => IFloorPosture {
  const { skeleton, resolve, joints, stages } = props;
  const entry: Map<Bone, IAutoMovieJointPose> = new Map(joints.map((joint): [Bone, IAutoMovieJointPose] => [joint.bone, joint]));
  const moved: ReadonlySet<Bone> = new Set([
    ...entry.keys(), ...stages.flatMap((stage: IFloorStage): Bone[] => Object.keys(stage.joints) as Bone[]),
  ]);
  function angles({ joints: stated }: IFloorStage, bone: Bone): readonly number[] {
    return stated[bone] ?? AXES.map((axis): number =>
      entry.get(bone)?.[axis] ?? AutoMovieHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0);
  }
  const tables: ReadonlyMap<Bone, readonly number[]>[] = stages.map((stage: IFloorStage) =>
    new Map([...moved].map((bone: Bone): [Bone, readonly number[]] => [bone, angles(stage, bone)])));
  const turns: ((share: number) => IAutoMovieQuaternion)[] = stages.slice(1).map((to: IFloorStage, k: number) =>
    Q.prepareSlerp(stages[k]!.rotation, to.rotation));
  return (k: number, share: number): IFloorPosture => {
    const from: ReadonlyMap<Bone, readonly number[]> = tables[k]!, to: ReadonlyMap<Bone, readonly number[]> = tables[k + 1]!;
    const pose: IAutoMovieJointPose[] = [...moved].map((bone: Bone): IAutoMovieJointPose => {
      const a: readonly number[] = from.get(bone)!, b: readonly number[] = to.get(bone)!;
      function angle(i: number): number {
        return share === 1 ? b[i]! : a[i]! + (b[i]! - a[i]!) * share;
      }
      return { bone, flexion: angle(0), abduction: angle(1), twist: angle(2) };
    });
    return {
      rotation: share === 0 ? stages[k]!.rotation : share === 1 ? stages[k + 1]!.rotation : turns[k]!(share),
      joints: pose, bones: resolve({ skeleton, root: null, joints: pose }),
    };
  };
}
