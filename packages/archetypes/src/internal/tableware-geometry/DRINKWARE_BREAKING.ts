/**
 * A beer bottle's breaking energy, joules, by its fill: "Full bottles broke
 * at 30J impact energy, empty bottles at 40J", standard half-litre beer
 * bottles in a drop tower (Bolliger et al., Are full or empty beer bottles
 * sturdier and does their fracture-threshold suffice to break the human
 * skull?, J. Forensic Leg. Med. 16(3):138-142, 2009, abstract,
 * https://britglass.org.uk/knowledge-base/digital-library-and-information-services/are-full-or-empty-beer-bottles-sturdier-and).
 * These two fill endpoints publish fracture thresholds in the model.
 */
export const DRINKWARE_BREAKING: Readonly<Record<number, number>> = {
  0: 40,
  1: 30,
};
