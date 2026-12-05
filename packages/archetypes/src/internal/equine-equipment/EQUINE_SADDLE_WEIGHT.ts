/**
 * The riding saddle's mass, kilograms: the Wintec 500 All Purpose's
 * "Approximate weight: 5.4 kg/11.9 lb", stirrup straps and girth not
 * included, at its maker's page
 * (https://wintec-saddles.com.au/products/wintec-500-all-purpose), the saddle
 * whose seat sizes `AutoMovieArchetypeEquine.SEATS` reads. It is added on top
 * of the equid's drawn mass, its share that weight as a percent of the
 * equid's. The stirrups, the leathers, the reins and the lead rope are
 * massless, a share of 0: no maker's weight was read for them (searched:
 * Weaver's lead ropes, retailer shipping weights only, 1.0 to 1.3 lb,
 * secondary).
 */
export const EQUINE_SADDLE_WEIGHT: number = 5.4;
