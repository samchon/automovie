/**
 * The share of a two-bone chain's length past which its reach is softened: the
 * ratio ozz-animation's two-bone IK sample runs with (`soften_ = .97f`,
 * `samples/two_bone_ik/sample_two_bone_ik.cc` at 744eb9d99f60), the job
 * letting the chain fall behind its target from there so it never snaps flat
 * (`include/ozz/animation/runtime/ik_two_bone_job.h`, `soften`).
 */
export const SOFTEN: number = 0.97;
