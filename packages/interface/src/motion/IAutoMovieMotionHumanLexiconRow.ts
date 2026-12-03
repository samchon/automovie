import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";

/**
 * One row of the lexicon: a shipped template under a name of its own, with some
 * of its parameters fixed. It is data; `AutoMovieMotionHumanLexicon.register`
 * reads it into the registration the grammar runs.
 */
export interface IAutoMovieMotionHumanLexiconRow {
  /** The group the row is listed under, such as `blade` or `gait`. */
  group: string;

  /** The row's name, as a composition calls it. */
  name: AutoMovieMotionHumanActionKey;

  /** The name of the template it is a row of, its descriptor's `name`. */
  template: AutoMovieMotionHumanActionKey;

  /** The template's parameters the row fixes; the composition gives the rest. */
  fixed: object;
}
