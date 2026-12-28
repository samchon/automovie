import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";

/**
 * What an ice hockey stick measures where its author says nothing.
 *
 * The length, the blade's reach and the shaft's section take the rule's bound,
 * which no other stick has to keep. The lie is a 5, whose shaft and blade stand
 * 135 degrees apart. No rule or maker's sheet states the blade's curve or its
 * heel, which are estimated.
 *
 * @reference [IIHF, Official Rule Book 2026/27, Rule 10.1](https://test.rulebook.iihf.com/documents/rule-book-2026-27/10):
 *   at most 1.63 m from the heel to the shaft's end and 32.0 cm to the blade's
 * @reference [IIHF, Rule 222](https://stats.iihf.com/hockey/rules/img/sec2.pdf): a
 *   shaft at most 3 cm wide and 2.5 cm thick
 * @reference [Wikipedia, Ice hockey stick](https://en.wikipedia.org/wiki/Ice_hockey_stick):
 *   the lie
 */
export const ICE_HOCKEY_STICK_REFERENCE = {
  length: 1.63,
  reach: 0.32,
  width: 0.03,
  depth: 0.025,
  curve: 0.03,
  lie: 135,
  neck: 0.08,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeIceHockeyStick.Dimension, number>>
>;
