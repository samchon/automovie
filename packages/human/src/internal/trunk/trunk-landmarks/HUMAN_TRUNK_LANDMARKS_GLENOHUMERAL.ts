import { HUMAN_ARM_BONES_ACROMION } from "../../arm/arm-bones/HUMAN_ARM_BONES_ACROMION";

/**
 * Historical longitudinal approximation retained for legacy consumers.
 * Active placement uses ShoulderJoint; actual AR conversion reads its
 * projection rather than combining this offset with the new generic.
 */
export const HUMAN_TRUNK_LANDMARKS_GLENOHUMERAL: number = HUMAN_ARM_BONES_ACROMION;
