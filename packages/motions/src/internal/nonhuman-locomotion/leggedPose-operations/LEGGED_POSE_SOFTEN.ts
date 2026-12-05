/**
 * The share of a leg's straight reach a foot's joint may lie from the leg's
 * first joint. A leg laid flat has no bend for FABRIK to converge on, so its
 * reach misses and drops the sole's attitude; the body sinks instead. Ozz
 * Animation's two-bone sample softens its chains from the same 0.97
 * (ozz-animation 744eb9d, `IKTwoBoneJob::soften`,
 * samples/two_bone_ik/sample_two_bone_ik.cc).
 */
export const LEGGED_POSE_SOFTEN: number = 0.97;
