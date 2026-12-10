import type {
  AutoMovieClinicalAxis,
  IAutoMovieHelperBone,
  IAutoMovieHelperFollowTerm,
  IAutoMovieHelperPose,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { clampHelperPose } from "./clampHelperPose";

/**
 * Prepare the shares of humanoid bones' angles that following helpers add to
 * their own, as an eyelid follows its eye.
 *
 * Each term of a following helper adds the share of its source bone's pose
 * angle on the term's source axis that the angle's sign selects, a null angle
 * read as zero, to the helper's angle on the term's helper axis; terms add,
 * and the sum with the helper's own pose is clamped to its constraint. Read it
 * on the pose about to be placed, after gaze and expression joints are
 * resolved, so a lid follows its eye whether a pose or a channel turned it.
 *
 * @param skeleton The skeleton declaring the helpers.
 * @returns The reader of a pose; the pose itself when no helper follows or no
 *   source angle moves one.
 */
export function prepareResolveHelperFollow(
  skeleton: Pick<IAutoMovieSkeleton, "helpers">,
): (pose: IAutoMoviePose) => IAutoMoviePose {
  const followers: IAutoMovieHelperBone[] = (skeleton.helpers ?? []).filter(
    (helper: IAutoMovieHelperBone): boolean =>
      helper.follow !== undefined &&
      helper.follow !== null &&
      helper.follow.terms.length !== 0,
  );
  if (followers.length === 0)
    return (pose: IAutoMoviePose): IAutoMoviePose => pose;
  const added: Record<AutoMovieClinicalAxis, number> = {
    flexion: 0,
    abduction: 0,
    twist: 0,
  };

  return (pose: IAutoMoviePose): IAutoMoviePose => {
    let helpers: IAutoMovieHelperPose[] | undefined;
    for (const helper of followers) {
      const source: IAutoMovieJointPose | undefined = findLast(
        pose.joints,
        helper.follow!.source,
      );
      added.flexion = 0;
      added.abduction = 0;
      added.twist = 0;
      let moved: boolean = false;
      for (const term of helper.follow!.terms) {
        const share: number = shareOf(term, source);
        if (share === 0) continue;
        added[term.to] += share;
        moved = true;
      }
      if (!moved) continue;
      helpers ??= [...(pose.helpers ?? [])];
      let place: number = helpers.length - 1;
      while (place >= 0 && helpers[place]!.bone !== helper.bone) --place;
      const own: IAutoMovieHelperPose | undefined =
        place < 0 ? undefined : helpers[place];
      const followed: IAutoMovieHelperPose = clampHelperPose(helper, {
        bone: helper.bone,
        flexion: (own?.flexion ?? 0) + added.flexion,
        abduction: (own?.abduction ?? 0) + added.abduction,
        twist: (own?.twist ?? 0) + added.twist,
        ...(own?.translation === undefined
          ? {}
          : { translation: own.translation }),
      });
      if (place < 0) helpers.push(followed);
      else helpers[place] = followed;
    }
    return helpers === undefined ? pose : { ...pose, helpers };
  };
}

function shareOf(
  term: IAutoMovieHelperFollowTerm,
  source: IAutoMovieJointPose | undefined,
): number {
  const angle: number = source?.[term.from] ?? 0;
  return angle === 0 ? 0 : angle * (angle > 0 ? term.positive : term.negative);
}

function findLast(
  joints: readonly IAutoMovieJointPose[],
  bone: IAutoMovieJointPose["bone"],
): IAutoMovieJointPose | undefined {
  for (let i: number = joints.length - 1; i >= 0; --i)
    if (joints[i]!.bone === bone) return joints[i];
  return undefined;
}
