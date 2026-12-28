import type { AutoMovieArchetypeTarget } from "../../models/sport/field/AutoMovieArchetypeTarget";

/**
 * What each target measures where its author says nothing. No source gives how
 * deep a dartboard's sisal lies on its backing or how thick a paper face is, so
 * each `layer` is estimated, and the dartboard's `depth` is what the layer
 * leaves of 38.1 mm. A dartboard weighs the middle of the range read.
 *
 * @reference [Government of Western Australia, Sports dimensions guide, Darts](https://cits.wa.gov.au/sport-and-recreation/sports-dimensions-guide/darts):
 *   340 mm across the double wire, 451 mm overall, the bull 1.73 m above the floor
 * @reference [Dimensions.com, Dartboard](https://dimensions.com/element/dartboard):
 *   38.1 mm deep and 4.54 to 5.44 kg
 * @reference [World Archery, Rulebook, Book 3, Target Archery, 2019](https://archerycanada.ca/wp-content/uploads/2019/06/EN-Book-3-Target-Archery.pdf):
 *   faces hang with a middle 130 cm above the floor
 * @reference [Merlin Archery, Layered foam target](https://www.merlinarchery.co.uk/merlin-layered-foam-target.html):
 *   the 130 cm target is 130 cm wide, 30 cm deep and 145 cm tall
 */
export const TARGET_REFERENCE = {
  dartboard: {
    face: 0.34,
    width: 0.451,
    height: 0.451,
    depth: 0.0131,
    layer: 0.025,
    middle: 1.73,
    mass: 4.99,
  },
  archery: {
    face: 1.22,
    width: 1.3,
    height: 1.45,
    depth: 0.3,
    layer: 0.001,
    middle: 1.3,
  },
} as const satisfies Readonly<
  Record<
    AutoMovieArchetypeTarget.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeTarget.Dimension, number>>>
  >
>;
