import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";

/**
 * The share of a hoof's fore-and-aft travel that its top joint follows, fore
 * and hind: the shoulder joint's travel under a scapula of 0.311 of the
 * withers height (Matsuura et al. 2008) turning through 19.4 degrees, and the
 * hip joint's under the pelvis's 8.2 degrees (Back et al. 1996), each over
 * the 1.1 m a hoof travels in stance; derived, not measured.
 */
export const EQUINE_GAIT_FOLLOW: Readonly<AutoMovieArchetypeEquineGait.IFollow> = {
  fore: 0.16,
  hind: 0.05,
};
