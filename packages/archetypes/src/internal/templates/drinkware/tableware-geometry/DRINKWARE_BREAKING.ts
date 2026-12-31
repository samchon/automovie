/**
 * The energy that broke a half-litre beer bottle in a drop tower, joules, by its
 * fill. Only an empty one, 0, and a full one, 1, were tested.
 *
 * @reference [Bolliger et al. 2009](https://britglass.org.uk/knowledge-base/digital-library-and-information-services/are-full-or-empty-beer-bottles-sturdier-and):
 *   full bottles broke at 30 J and empty ones at 40 J.
 */
export const DRINKWARE_BREAKING: Readonly<Partial<Record<number, number>>> = {
  0: 40,
  1: 30,
};
