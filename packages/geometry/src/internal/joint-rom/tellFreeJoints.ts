import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Tell in one warning which of the read joints state no range.
 *
 * Such a joint turns freely, because no other range can be known. A root is not
 * told: it stands in the world and has no joint.
 *
 * @param bones The bones whose ranges the caller reads.
 * @param path Diagnostic address of the joints.
 */
export function tellFreeJoints(
  bones: readonly Pick<IAutoMovieBone, "bone" | "parent" | "constraint">[],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const free: AutoMovieHumanoidBone[] = bones
    .filter(({ parent, constraint }): boolean => parent !== null && constraint === null)
    .map(({ bone }): AutoMovieHumanoidBone => bone);
  if (free.length > 0)
    collector.push(
      "missing",
      path,
      `a stated range for ${free.join(", ")}, which without one turns freely`,
      free,
      undefined,
      "warning",
    );
}
