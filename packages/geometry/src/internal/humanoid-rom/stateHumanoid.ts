import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointSumLimit,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { listJointFollows } from "../pose-resolution/listJointFollows";
import { DEFAULT_HUMANOID_FOLLOWS } from "./DEFAULT_HUMANOID_FOLLOWS";
import { DEFAULT_HUMANOID_ROM } from "./DEFAULT_HUMANOID_ROM";
import { DEFAULT_HUMANOID_SUM_LIMITS } from "./DEFAULT_HUMANOID_SUM_LIMITS";
import { DEFAULT_HUMANOID_TURNS } from "./DEFAULT_HUMANOID_TURNS";

/**
 * State on a person's skeleton all that its joints need: ranges, axes, shared
 * limits, follows and turns.
 *
 * General readers take nothing from the name of a bone. So whoever makes a
 * skeleton of a person writes the tables of a person onto it, once, by this.
 *
 * @param skeleton Bones named as a person's. What it states itself is kept.
 * @returns The stated skeleton. A bone that the table of ranges leaves out, as the
 *   hips, stays free. A shared limit names the present bones only.
 */
export function stateHumanoid(
  skeleton: IAutoMovieSkeleton,
): IAutoMovieSkeleton {
  const present: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    skeleton.bones.map(({ bone }): AutoMovieHumanoidBone => bone),
  );
  function held(
    terms: readonly IAutoMovieJointSumLimit.ITerm[],
  ): IAutoMovieJointSumLimit.ITerm[] {
    return terms.filter(({ bone }): boolean => present.has(bone));
  }
  return {
    ...skeleton,
    bones: skeleton.bones.map(
      (bone): IAutoMovieBone => ({
        ...bone,
        constraint: bone.constraint ?? DEFAULT_HUMANOID_ROM[bone.bone] ?? null,
        axes: bone.axes ?? HUMANOID_JOINT_AXES[bone.bone] ?? DEFAULT_JOINT_AXES,
      }),
    ),
    sumLimits:
      skeleton.sumLimits ??
      DEFAULT_HUMANOID_SUM_LIMITS.map(
        (limit): IAutoMovieJointSumLimit => ({
          ...limit,
          of: held(limit.of),
          ...(limit.by === undefined ? {} : { by: held(limit.by) }),
        }),
      ).filter(({ of }): boolean => of.length > 0),
    follows:
      skeleton.follows ??
      listJointFollows({
        bones: skeleton.bones,
        follows: [...DEFAULT_HUMANOID_FOLLOWS],
      }),
    turns:
      skeleton.turns ??
      DEFAULT_HUMANOID_TURNS.filter(({ bone }): boolean => present.has(bone)),
  };
}
