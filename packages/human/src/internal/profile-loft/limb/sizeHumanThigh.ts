import type { broadenHumanThigh } from "./broadenHumanThigh";

/** Girth for a millimetre at one side of a round section. */
const ROUND: number = Math.PI / 2;

/**
 * Share what a thigh is less than the hip over it among its outer side, its front and its back.
 *
 * On a long way down the side and the front go out as `broadenHumanThigh` says and the back goes in under the buttock. On a
 * short way no side changes by more than the way allows, so the front takes what the back leaves, and the outer side the last
 * of it: thighs are surveyed as broad as the hips over them, and with an even share a heavy hip was drawn in over its thigh.
 * Where not even that is enough, all three change alike.
 *
 * @param out Ways out of the side and the front.
 * @param less How much shorter the tape of the thigh is than that round the hip's own half.
 * @returns How far the outer side, the front and the back go in. A negative one goes out.
 */
export function sizeHumanThigh(
  { side, front, most }: ReturnType<typeof broadenHumanThigh>, less: number,
): readonly [side: number, front: number, back: number] {
  const whole: number = less / ROUND;
  const reach: number = Math.max(most, Math.abs(whole) / 3);
  const hold = (change: number): number => Math.min(
    reach,
    Math.max(-reach, change),
  );
  const behind: number = hold(whole + side + front);
  const ahead: number = hold(whole + side - behind);
  return [whole - behind - ahead, ahead, behind];
}
