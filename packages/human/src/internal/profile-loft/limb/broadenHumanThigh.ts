/**
 * How far the outer side of a thigh goes out from the hip over it.
 *
 * People are measured with their legs together. At rest the legs stand apart, and each thigh begins beside the middle, so
 * its outer side stands farther out by as much. Two parabolas lead each side to the fold, which bend by `4 * change / way²`,
 * so a short way allows less. The front does not go out: the depth of the hip already holds the front of the thigh, and the
 * bone leads the thigh backwards from there.
 *
 * @param half Half of the hip breadth, in millimetres.
 * @param clear Way from the middle of the body to the thigh.
 * @param way Way from the seat down to the fold.
 * @returns The way out, and the greatest change of a side on this way.
 */
export function broadenHumanThigh(
  half: number, clear: number, way: number,
): { readonly side: number; readonly most: number } {
  const most: number = way * way / (4 * BEND);
  return { side: Math.min(most, (BROAD - 1) * half + clear), most };
}

/**
 * Breadth of one thigh at the fold of the buttock against half the hip breadth, which is taken at the seat.
 *
 * DERIVED: one thigh is 0.99 (women) and 1.03 (men) of half the greatest hip breadth, and that one is 1.027 and 1.013 of
 * the hip breadth at the seat (AIST/HQL 2003, 48 women and 49 men who were measured at both levels).
 */
const BROAD: number = 1.03;

/** Own: least radius of the skin along the body, in millimetres. A turn shows as an edge from 30 on, and the thigh tapers besides. */
const BEND: number = 40;
