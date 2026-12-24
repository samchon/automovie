/**
 * Stand-off from the globe where the lids stop conforming to it, in equatorial
 * radii.
 *
 * ESTIMATE: skin conforms fully within a sixth of the radius, 2 mm on an adult
 * globe and about the thickness of a lid, and not at all beyond a third. A
 * smoothstep joins the two. The bound must exceed the inner one. A larger value
 * draws cheek and brow along with the lid, and a smaller one folds the skin at
 * the orbital rim.
 */
export const HUMAN_LID_OUTER: number = 1 / 3;
