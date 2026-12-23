import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/**
 * What a stick measures where its author says nothing.
 *
 * Every size a rule bounds takes the rule's bound, by the sources of
 * `STICK_LIMITS`. The ice hockey stick's lie is a 5, whose shaft and blade stand
 * 135 degrees apart (https://en.wikipedia.org/wiki/Ice_hockey_stick). The field
 * hockey stick's head is 46 mm broad and its handle 30 mm thick
 * (https://en.wikipedia.org/wiki/Field_hockey_stick). The lacrosse ball is 20 cm
 * round, between the 19.7 and 20.3 cm of Sixes Rule 2.1.1.
 *
 * No rule or maker's sheet states the rest, and it is authored: the ice blade's
 * curve and heel, the thickness of the field hockey head and its taped length,
 * how the cricket bat's back, face and shoulders run, and the crosse's rim,
 * strings and pocket.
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
