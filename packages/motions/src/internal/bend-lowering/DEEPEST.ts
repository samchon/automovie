import { HUMAN_TRUNK_POSE_HIP_FLEXION } from "../trunk-pose/HUMAN_TRUNK_POSE_HIP_FLEXION";

/**
 * The deepest trunk inclination `pitch` searches, degrees: all the pelvis can
 * tilt before the hip passes its flexion (`HUMAN_TRUNK_POSE_HIP_FLEXION`) plus the 40
 * degrees of lumbar flexion at full forward bending (Esola et al. 1996, Spine
 * 21:71), the most a standing trunk inclines.
 */
export const DEEPEST: number = HUMAN_TRUNK_POSE_HIP_FLEXION + 40;
