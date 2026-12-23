import type { AutoMovieMotionHumanActionName } from "./AutoMovieMotionHumanActionName";

/**
 * The name an action is performed under: one of the vocabulary's own names, or
 * the name a production gave a law of its own
 * (`IAutoMovieMotionHumanActionLaw.name`).
 *
 * `AutoMovieMotionHumanActionName` stays the closed list of what the package
 * ships, so an editor completes it and documentation lists it. A law of a
 * production's own carries a name this package cannot know, so every place
 * that only carries a name through (a placed action, a cancel table's key, an
 * entry state) takes this wider type.
 *
 * @todo Waits for the engine to compile a declaration by its contents and never
 *   by its name. Then an identifier and the declaration's own typed parameters
 *   replace this type.
 */
export type AutoMovieMotionHumanActionKey =
  | AutoMovieMotionHumanActionName
  | (string & {});
