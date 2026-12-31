import type { ISeamSlopeMiss } from "./ISeamSlopeMiss";

/** Phases from and to, on one ring. */
type Interval = readonly [number, number];

/**
 * Prove a limit on the angle between both sides of a seam over every piece of it, halving a piece
 * whose bound does not settle it. A place beyond the limit is an excess. A piece that the
 * halvings cannot settle has none, and stays unproven.
 *
 * @param pieces The pieces in the order of their spans. Both phases of one move together.
 * @param holds Whether the limit is proven over a whole piece.
 * @param angleAt Degrees at the middle of a piece, or `null` where a side has no tangent plane.
 * @param limit Degrees.
 */
export function proveSeamSlope(
  pieces: readonly { readonly span: number; readonly a: Interval; readonly b: Interval }[],
  holds: (a: Interval, b: Interval) => boolean,
  angleAt: (a: Interval, b: Interval) => number | null,
  limit: number,
): ISeamSlopeMiss | null {
  let halvings: number = 0;
  for (const { span, a, b } of pieces) {
    const open: (readonly [Interval, Interval])[] = [[a, b]];
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      const [own, peer]: readonly [Interval, Interval] = next;
      if (holds(own, peer)) continue;
      const angle: number | null = angleAt(own, peer);
      if (angle === null) return { span, angle: null, flat: true };
      if (angle > limit) return { span, angle, flat: false };
      const middle: number = (own[0] + own[1]) / 2;
      const across: number = (peer[0] + peer[1]) / 2;
      if (++halvings > SLOPE_HALVINGS || middle === own[0] || middle === own[1])
        return { span, angle: null, flat: false };
      open.push([[middle, own[1]], [across, peer[1]]], [[own[0], middle], [peer[0], across]]);
    }
  }
  return null;
}

/** Halvings that one proof may spend, so that a limit which a whole stretch touches ends. */
const SLOPE_HALVINGS: number = 4096;
