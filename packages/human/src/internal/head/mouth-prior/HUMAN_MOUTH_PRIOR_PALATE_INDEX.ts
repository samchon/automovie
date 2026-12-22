/**
 * Height of the palate's vault above the occlusal plane at the first molars,
 * as a share of the distance between them (Korkhaus' palatal index).
 *
 * ESTIMATE. The index's formula was confirmed, its norm of 0.42 was not read at
 * the source. It places the roof that the tongue presses in speech. Bounds: a
 * flat palate lies near 0.3 and a high one near 0.5, and
 * `humanOralCavity` keeps the vault above the resting tongue.
 */
export const HUMAN_MOUTH_PRIOR_PALATE_INDEX: number = 0.42;
