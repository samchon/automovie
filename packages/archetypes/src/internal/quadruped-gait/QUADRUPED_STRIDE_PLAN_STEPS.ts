/*
 * The bounded stride-phase plan of a quadruped ride: the hoof phase against
 * film time, each stride's gait and lead, and each hoof's landing phases.
 */
/**
 * Phase cells over the trajectory; each admits one stride decision, so capacity
 * depends on duration rather than an asserted biological period floor.
 */
export const QUADRUPED_STRIDE_PLAN_STEPS: number = 2000;
