import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";

/**
 * What a field hockey stick measures where its author says nothing.
 *
 * The length and the head's open end take the rule's bound, which no other
 * stick has to keep. The head is 46 mm broad and the handle 30 mm thick. No
 * source states the head's thickness or the taped length, which are estimated.
 *
 * @reference [FIH, Rules of Hockey 2026, 2.2, 2.8, 2.17 and 2.18](https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf):
 *   at most 105 cm long and 737 g, through a ring of 51 mm, the head's open end at
 *   most 100 mm up
 * @reference [Wikipedia, Field hockey stick](https://en.wikipedia.org/wiki/Field_hockey_stick):
 *   the head's breadth and the handle's thickness
 */
export const FIELD_HOCKEY_STICK_REFERENCE = {
  length: 1.05,
  head: 0.1,
  width: 0.046,
  depth: 0.023,
  handleDiameter: 0.03,
  gripLength: 0.3,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeFieldHockeyStick.Dimension, number>>
>;
