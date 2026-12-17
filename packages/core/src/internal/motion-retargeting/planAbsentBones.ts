import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieCoreText } from "../../text/AutoMovieCoreText";
import type { IAbsentBones } from "./IAbsentBones";

/** Optional VRM bones that carry others, each after its parent. */
const CARRIERS: ReadonlySet<AutoMovieHumanoidBone> =
  new Set<AutoMovieHumanoidBone>([
    "chest",
    "upperChest",
    "neck",
    "leftShoulder",
    "rightShoulder",
  ]);

/**
 * Finds the source bones a smaller target lacks and the bones that take their
 * rotation over.
 *
 * Only an optional bone with children can be absent: `chest`, `upperChest`,
 * `neck` and the shoulders. Each of its source children becomes required, or is
 * absent in turn. Any other missing bone stays required.
 *
 * Follows "When the target model has few bones" in
 * `how_to_transform_human_pose.md` of `VRMC_vrm_animation-1.0`, vrm-c's
 * `vrm-specification` at 94e82dd346.
 *
 * @param required Bones the motion or the caller names.
 * @param explicit Bones the caller requires on both rigs whatever the motion is.
 */
export function planAbsentBones(
  required: readonly AutoMovieHumanoidBone[],
  explicit: readonly AutoMovieHumanoidBone[],
  source: IAutoMovieSkeleton,
  target: IAutoMovieSkeleton,
): IAbsentBones {
  const onTarget: Set<AutoMovieHumanoidBone> = new Set(
    target.bones.map(({ bone }: IAutoMovieBone): AutoMovieHumanoidBone => bone),
  );
  const onSource: Set<AutoMovieHumanoidBone> = new Set(
    source.bones.map(({ bone }: IAutoMovieBone): AutoMovieHumanoidBone => bone),
  );
  const needed: Set<AutoMovieHumanoidBone> = new Set(required);
  const absent: Set<AutoMovieHumanoidBone> = new Set();

  // A set also visits what is added during the walk.
  const heirs: Set<AutoMovieHumanoidBone> = new Set();
  for (const bone of needed) {
    if (
      !CARRIERS.has(bone) ||
      onTarget.has(bone) ||
      !onSource.has(bone) ||
      explicit.includes(bone)
    )
      continue;
    absent.add(bone);
    for (const child of source.bones)
      if (child.parent === bone) {
        needed.add(child.bone);
        heirs.add(child.bone);
      }
  }
  return {
    absent: new Set(
      [...CARRIERS].filter((bone: AutoMovieHumanoidBone): boolean =>
        absent.has(bone),
      ),
    ),
    heirs: new Set(
      [...heirs].filter(
        (bone: AutoMovieHumanoidBone): boolean => !absent.has(bone),
      ),
    ),
    required: [...needed]
      .filter((bone: AutoMovieHumanoidBone): boolean => !absent.has(bone))
      .sort(AutoMovieCoreText.compareCodeUnits),
  };
}
