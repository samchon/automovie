/**
 * Authored sizes of a rack whose author states none.
 *
 * `front` and `rear` are the feet ahead of an upright and behind it, metres.
 * `hole` is a hole's diameter as a share of the distance between two holes.
 */
export const RACK_REFERENCE: Readonly<{ front: number; rear: number; hole: number }> = {
  front: 0.3,
  rear: 0.6,
  hole: 0.6,
};
