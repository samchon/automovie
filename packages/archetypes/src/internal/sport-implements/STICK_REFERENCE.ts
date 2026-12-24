import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/**
 * What a stick measures where its author says nothing.
 *
 * Every size a rule bounds takes the rule's bound, which no other stick has to
 * keep. The ice hockey stick's lie is a 5, whose shaft and blade stand 135
 * degrees apart. The field hockey stick's head is 46 mm broad and its handle 30 mm
 * thick. The lacrosse ball is 20 cm round, between the 19.7 and 20.3 cm of Sixes
 * Rule 2.1.1.
 *
 * No rule or maker's sheet states the rest, and it is authored: the ice blade's
 * curve and heel, the thickness of the field hockey head and its taped length,
 * how the cricket bat's back, face and shoulders run, and the crosse's rim,
 * strings and pocket.
 *
 * @reference IIHF, Official Rule Book 2026/27, Rule 10.1,
 *   https://test.rulebook.iihf.com/documents/rule-book-2026-27/10: at most 1.63 m
 *   from the heel to the shaft's end and 32.0 cm to the blade's
 * @reference IIHF, Rule 222, https://stats.iihf.com/hockey/rules/img/sec2.pdf: a
 *   shaft at most 3 cm wide and 2.5 cm thick
 * @reference Wikipedia, Ice hockey stick,
 *   https://en.wikipedia.org/wiki/Ice_hockey_stick: the lie
 * @reference FIH, Rules of Hockey 2026, 2.2, 2.8, 2.17 and 2.18,
 *   https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf: at
 *   most 105 cm long and 737 g, through a ring of 51 mm, the head's open end at
 *   most 100 mm up
 * @reference Wikipedia, Field hockey stick,
 *   https://en.wikipedia.org/wiki/Field_hockey_stick: the head's breadth and the
 *   handle's thickness
 * @reference World Lacrosse, Sixes Rules 2026–28, 2.1.1 and 2.2.1,
 *   https://worldlacrosse.sport/wp-content/uploads/2026/05/26-28-Sixes-Rule-Book_v2_0526.pdf:
 *   the ball, and the head's least length and width
 * @reference MCC, Laws of Cricket, 2017 Code 3rd Edition 2022, Law 5,
 *   https://www.lords.org/getmedia/81bd1d01-c7e7-42f6-ac70-80473a050c32/Laws-of-Cricket-2017-Code-3rd-Edition-2022_1.docx:
 *   a bat at most 96.52 cm long, 10.8 cm wide and 6.7 cm deep, its edges at most
 *   4.0 cm
 */
export const STICK_REFERENCE: Readonly<
  Record<
    AutoMovieArchetypeStick.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeStick.Dimension, number>>>
  >
> = {
  iceHockey: {
    length: 1.63,
    reach: 0.32,
    width: 0.03,
    depth: 0.025,
    curve: 0.03,
    lie: 135,
    neck: 0.08,
  },
  fieldHockey: {
    length: 1.05,
    head: 0.1,
    width: 0.046,
    depth: 0.023,
    handleDiameter: 0.03,
    gripLength: 0.3,
  },
  lacrosse: {
    head: 0.254,
    width: 0.15,
    rim: 0.007,
    string: 0.0015,
    pocketDepth: 0.045,
    ballDiameter: 0.0637,
  },
  cricketBat: {
    length: 0.9652,
    width: 0.108,
    depth: 0.067,
    edge: 0.04,
    swell: 0.2,
    toeDepth: 0.035,
    shoulder: 0.03,
    shoulderDepth: 0.035,
    camber: 0.002,
    bow: 0.012,
  },
};
