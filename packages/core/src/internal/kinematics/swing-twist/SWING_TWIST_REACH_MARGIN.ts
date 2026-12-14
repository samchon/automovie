/**
 * How far past its closed-form end an admitted interval is taken, degrees:
 * past the rounding of the scan's own reading of a direction, far under the
 * scan's half-degree step.
 */
export const SWING_TWIST_REACH_MARGIN: number = 1e-6;
