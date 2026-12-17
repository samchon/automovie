/**
 * The gaits a four-legged animal's gait table can define.
 *
 * Only `canter` and `gallop` have a left and a right lead.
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
