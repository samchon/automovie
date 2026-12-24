/**
 * Stand-off from the globe where the lids stop conforming to it, metres.
 *
 * ESTIMATE: skin conforms fully within 2 mm, about the thickness of a lid, and
 * not at all beyond 4 mm. A smoothstep joins the two. A lid is as thick over a
 * small eyeball as over a large one, so neither follows the globe. The bound must
 * exceed the inner one. A larger value draws cheek and brow along with the lid,
 * and a smaller one folds the skin at the orbital rim.
 */
export const HUMAN_LID_OUTER: number = 0.004;
