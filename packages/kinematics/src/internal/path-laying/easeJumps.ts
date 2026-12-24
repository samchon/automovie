import type { ILine } from "./ILine";

/**
 * Take the jumps out of a number that is linear in each leg: a bend, or a slope.
 *
 * A jump between two legs is spread over a stretch with half of it on each side. What is
 * added before the joint is what is taken behind it, so the sum over each leg stays, and
 * with it the angle or the height that the legs state. A jump from what is there at the
 * begin has no leg before it. There the number goes past that of the leg by half of the
 * jump and comes back, which keeps the sum as well.
 *
 * @param legs Legs in order, each with its length and its number at both ends.
 * @param first The number that is there at the begin, or `null` when nothing moves there.
 * @param reach Metres over which a jump may be spread. A leg gives up to half of itself at
 *   each end.
 */
export function easeJumps(
  legs: readonly { readonly length: number; readonly begin: number; readonly end: number }[],
  first: number | null,
  reach: (jump: number, atBegin: boolean) => number,
): readonly ILine[] {
  const lines: ILine[] = [];
  let from: number = 0;
  legs.forEach(({ length, begin, end }, index) => {
    const [before, after] = [legs[index - 1], legs[index + 1]];
    const enters: number = before ? begin - before.end : first === null ? 0 : begin - first;
    const leaves: number = after ? after.begin - end : 0;
    const head: number = enters === 0 ? 0 : before ? Math.min(reach(enters, false), length, before.length) : Math.min(reach(enters, true), length / 2);
    const tail: number = leaves === 0 ? 0 : Math.min(reach(leaves, false), length, after!.length);
    const at = (s: number): number => {
      let value: number = begin + ((end - begin) * s) / length;
      if (before && s < head / 2) value -= (enters * (head / 2 - s)) / head;
      else if (!before && s < head) value += enters * (s < head / 2 ? (3 * s) / head - 1 : 1 - s / head);
      if (s > length - tail / 2) value += (leaves * (s - length + tail / 2)) / tail;
      return value;
    };
    const cuts: readonly number[] = [...new Set([0, head / 2, ...(before ? [] : [head]), length - tail / 2, length])].sort((a, b) => a - b);
    for (let cut: number = 1; cut < cuts.length; ++cut)
      lines.push({ from: from + cuts[cut - 1]!, to: cut === cuts.length - 1 ? from + length : from + cuts[cut]!, begin: at(cuts[cut - 1]!), end: at(cuts[cut]!) });
    from += length;
  });
  return lines;
}
