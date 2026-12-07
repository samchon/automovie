import type {
  AutoMovieHumanoidBone,
  IAutoMovieCapsuleProxy,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

/**
 * Require distinct skeleton endpoints that are declared and FK-reachable,
 * plus positive radius.
 */
export function validateCapsule(
  capsule: IAutoMovieCapsuleProxy,
  path: string,
  skeletonBones: ReadonlySet<AutoMovieHumanoidBone>,
  reachableBones: readonly AutoMovieHumanoidBone[],
  collector: IAutoMovieViolationAppendSink,
): boolean {
  let valid: boolean = true;
  function endpoint(bone: AutoMovieHumanoidBone, at: string): void {
    if (!skeletonBones.has(bone)) {
      valid = false;
      collector.push(
        "type",
        `${path}.${at}`,
        `capsule endpoint "${bone}" must exist in the target skeleton`,
        bone,
      );
    } else if (!reachableBones.includes(bone)) {
      valid = false;
      collector.push(
        "type",
        `${path}.${at}`,
        `capsule endpoint "${bone}" is declared but not reachable from a root bone via forward kinematics`,
        bone,
      );
    }
  }
  endpoint(capsule.from, "from");
  endpoint(capsule.to, "to");
  if (capsule.from === capsule.to) {
    valid = false;
    collector.push(
      "type",
      path,
      "capsule endpoints must be two distinct bones",
      { from: capsule.from, to: capsule.to },
    );
  }
  if (capsule.radius <= 0) {
    valid = false;
    collector.push(
      "range",
      `${path}.radius`,
      `capsule radius must be > 0, but was ${capsule.radius}`,
      capsule.radius,
    );
  }
  return valid;
}
