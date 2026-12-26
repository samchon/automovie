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

/** Girth for a millimetre at one side of a round section. */
const ROUND: number = Math.PI / 2;

/**
 * Share what a thigh is less than the hip over it among its outer side, its front and its back.
 *
 * On a long way down the side and the front keep their line and the back goes in under the buttock. Two parabolas lead
 * each side there, which bend by `4 * change / way²`, so on a short way the three share the change more evenly, until
 * none bends more sharply than `BEND` allows or all change alike.
 *
 * @param half Half of the hip breadth, in millimetres.
 * @param less How much shorter the tape of the thigh is than that round the hip's own half.
 * @param way Way from the seat down to the tape.
 * @param girth Tape round one thigh.
 * @returns How far the outer side, the front and the back go in. A negative one goes out.
 */
export function sizeHumanThigh(half: number, less: number, way: number, girth: number): readonly [side: number, front: number, back: number] {
  const even: number = less / (3 * ROUND);
  const [side, front]: readonly [number, number] = [(1 - BROAD) * half, -AHEAD * girth / (2 * Math.PI)];
  const wanted: readonly [number, number, number] = [side, front, less / ROUND - side - front];
  const most: number = way * way / (4 * BEND);
  const share: number = Math.max(0, wanted.reduce((least, change) => {
    const more: number = Math.abs(change - even);
    return more === 0 ? least : Math.min(least, (most - Math.sign(change - even) * even) / more);
  }, 1));
  const [out, ahead, behind]: readonly number[] = wanted.map((change) => even + share * (change - even));
  return [out!, ahead!, behind!];
}
