import type { broadenHumanThigh } from "./broadenHumanThigh";

/** Girth for a millimetre at one side of a round section. */
const ROUND: number = Math.PI / 2;

/**
 * Share what a thigh is less than the hip over it among its outer side, its front and its back.
 *
 * On a long way down the side and the front go out as `broadenHumanThigh` says and the back goes in under the buttock. On a
 * short way the three share the change more evenly, until none is greater than the way allows or all change alike.
 *
 * @param out Ways out of the side and the front.
 * @param less How much shorter the tape of the thigh is than that round the hip's own half.
 * @returns How far the outer side, the front and the back go in. A negative one goes out.
 */
export function sizeHumanThigh(
  { side, front, most }: ReturnType<typeof broadenHumanThigh>, less: number,
): readonly [side: number, front: number, back: number] {
  const even: number = less / (3 * ROUND);
  const wanted: readonly [number, number, number] = [-side, -front, less / ROUND + side + front];
  const share: number = Math.max(0, wanted.reduce((least, change) => {
    const more: number = Math.abs(change - even);
    return more === 0 ? least : Math.min(least, (most - Math.sign(change - even) * even) / more);
  }, 1));
  const [out, ahead, behind]: readonly number[] = wanted.map((change) => even + share * (change - even));
  return [out!, ahead!, behind!];
}
