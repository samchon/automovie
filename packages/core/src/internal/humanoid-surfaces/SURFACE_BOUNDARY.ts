/*
 * Metres a station may sit outside a collider and still count as on it: the
 * colliders are closed sets, so a station on a face or a cap must not miss by
 * rounding.
 */
export const SURFACE_BOUNDARY: number = 1e-9;
