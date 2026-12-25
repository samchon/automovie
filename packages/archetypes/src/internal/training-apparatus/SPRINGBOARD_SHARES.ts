/**
 * What a springboard is built by until its author states otherwise. The norm
 * prescribes the deck's outline and leaves these to the maker, so all are
 * estimates.
 *
 * `deck` is the deck's thickness as a share of its run-up edge's height. `base`
 * is the start of the base and `rows` are the places of the rows of springs, both
 * from the run-up edge as shares of the way to the crest. The base's start gives
 * its length where the author states none. `springs` counts the
 * springs of a row, `thickness` and `spring` are the base's thickness and a
 * spring's diameter, metres, and `press` is how far the deck turns down, degrees.
 */
export const SPRINGBOARD_SHARES = {
  deck: 0.75,
  base: 0.5,
  rows: [0.65, 1],
  springs: 3,
  thickness: 0.015,
  spring: 0.06,
  press: 5,
} as const;
