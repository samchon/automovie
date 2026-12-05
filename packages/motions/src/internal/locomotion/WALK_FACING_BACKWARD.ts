/*
 * How much of its speed and step a walk keeps when the body does not face the
 * way it goes: all of it forward, `BACKWARD` going backward, and going sideways
 * the step that does not cross the feet, the feet's rest separation, blended by
 * the squared cosine and sine of the angle between the way and the facing at
 * the walk's start. The cadence is the gait's own either way.
 */

/**
 * The share of the forward walking speed a backward walk keeps: the ratio of
 * the backward to the forward walk-to-run transition speeds of the same young
 * adults, 1.58 +/- 0.16 against 1.99 +/- 0.20 m/s (Hreljac et al. 2005, J
 * Sports Sci Med 4:446, 12 adults on a treadmill); cadence is the same either
 * way (Laufer 2005, J Gerontol A 60:627, 30 young adults on a walkway), so
 * the stride carries the ratio.
 */
export const WALK_FACING_BACKWARD: number = 1.58 / 1.99;
