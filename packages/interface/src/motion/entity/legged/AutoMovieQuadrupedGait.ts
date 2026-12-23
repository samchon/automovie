/**
 * The gaits a four-legged animal's gait table can define.
 *
 * Only `canter` and `gallop` have a left and a right lead.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export type AutoMovieQuadrupedGait =
  | "walk"
  | "trot"
  | "tolt"
  | "pace"
  | "runningWalk"
  | "rack"
  | "foxTrot"
  | "pasoLlano"
  | "pasoCorto"
  | "canter"
  | "gallop"
  | "passage"
  | "piaffe"
  | "reinBack";
