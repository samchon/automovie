/**
 * How far the outer side and the front of a thigh go out from the hip over it.
 *
 * People are measured with their legs together. At rest the legs stand apart, and each thigh begins beside the middle, so
 * its outer side stands farther out by as much. Two parabolas lead each side to the fold, which bend by `4 * change / way²`,
 * so a short way allows less.
 *
 * @param half Half of the hip breadth, in millimetres.
 * @param clear Way from the middle of the body to the thigh.
 * @param way Way from the seat down to the fold.
 * @param girth Tape round one thigh.
 * @returns Both ways out, and the greatest change of a side on this way.
 */
export function broadenHumanThigh(
  half: number, clear: number, way: number, girth: number,
): { readonly side: number; readonly front: number; readonly most: number } {
  const most: number = way * way / (4 * BEND);
  return {
    side: Math.min(most, (BROAD - 1) * half + clear),
    front: Math.min(most, AHEAD * girth / (2 * Math.PI)),
    most,
  };
}

/**
 * Breadth of one thigh at the fold of the buttock against half the hip breadth, which is taken at the seat.
 *
 * DERIVED: one thigh is 0.99 (women) and 1.03 (men) of half the greatest hip breadth, and that one is 1.027 and 1.013 of
 * the hip breadth at the seat (AIST/HQL 2003, 48 women and 49 men who were measured at both levels).
 */
const BROAD: number = 1.03;

/** The muscles in front of the thigh stand out before the hip by this share of the thigh's mean radius. ESTIMATE from the drawn average woman and man. */
const AHEAD: number = 0.115;

/** Own: least radius of the skin along the body, in millimetres. A turn shows as an edge from 30 on, and the thigh tapers besides. */
const BEND: number = 40;
