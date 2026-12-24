import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieJointTurn,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { readJointTurn } from "./readJointTurn";

/**
 * Prepare to give each joint the angle that comes with another angle of its own
 * ({@link IAutoMovieJointTurn}), where a pose leaves that angle open.
 *
 * The angle counts from the rest of the skeleton, because its bones already hold
 * the turn that they were bound with. So the rest pose stays what was bound. A
 * turn that no joint of the skeleton can take, or that has no row, is left out.
 *
 * @param restFrames Clinical rest frames, where given.
 * @returns The completion. Joints of which none turns come back as they are.
 */
export function prepareJointTurns(
  { bones, turns }: Pick<IAutoMovieSkeleton, "bones" | "turns">,
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>,
): (joints: IAutoMovieJointPose[]) => IAutoMovieJointPose[] {
  const present: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    bones.map(({ bone }): AutoMovieHumanoidBone => bone),
  );
  const steps = (turns ?? [])
    .filter(({ bone, axis, by, rows }): boolean =>
      present.has(bone) && axis !== by && rows.length > 0)
    .map(({ bone, axis, by, rows }) => {
      const leading: number = restFrames?.[bone]?.[by]?.neutral ?? 0;
      return {
        bone, axis, by, rows, leading,
        rest: (restFrames?.[bone]?.[axis]?.neutral ?? 0) - readJointTurn(rows, leading),
      };
    });
  return (joints: IAutoMovieJointPose[]): IAutoMovieJointPose[] => {
    let output: IAutoMovieJointPose[] = joints;
    for (const { bone, axis, by, rows, leading, rest } of steps) {
      const stated: IAutoMovieJointPose | undefined = [...output]
        .reverse()
        .find((joint): boolean => joint.bone === bone);
      const at: number = stated?.[by] ?? leading;
      if (stated === undefined || stated[axis] !== null || at === leading) continue;
      output = [
        ...output.filter((joint): boolean => joint.bone !== bone),
        { ...stated, [axis]: rest + readJointTurn(rows, at) },
      ];
    }
    return output;
  };
}
