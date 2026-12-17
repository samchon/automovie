import type { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";

/**
 * The finished seat of one quarter: the widest of its sections down to the seat,
 * each with its ease.
 *
 * `designs/penelope/src/shape.mjs` 103-105 of freesewing/freesewing `8a8de5a271`
 * (MIT, Joost De Cock) likewise has the wider of two sections govern the seat.
 */
export function trouserSeat(
  params: Trousers.IParams,
  quarter: keyof Trousers.IQuarters,
): number {
  return Math.max(
    params.seat[quarter] + params.seatEase[quarter],
    ...params.levels.map(({ arcs, ease }) => arcs[quarter] + ease[quarter]),
  );
}
