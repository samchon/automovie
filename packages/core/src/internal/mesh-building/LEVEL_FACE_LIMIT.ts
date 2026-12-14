/*
 * How aligned with world up a face normal may be before world up stops being a
 * usable in-plane reference: the cosine of about `0.081` degrees off level.
 */
export const LEVEL_FACE_LIMIT: number = 1 - 1e-6;
