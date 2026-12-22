/**
 * Typed reason a numerical solve, search or certification stopped.
 *
 * Only `infeasible` establishes that no admissible solution exists.
 * `exhausted`, `stalled`, `singular`, `seed` and `unbounded` leave feasibility
 * undecided. `invalidInput`, `missingEvidence` and `nonfinite` report unmet
 * preconditions or arithmetic overflow.
 */
export type AutoMovieSolverTermination =
  | "infeasible"
  | "unbounded"
  | "stalled"
  | "exhausted"
  | "singular"
  | "seed"
  | "invalidInput"
  | "missingEvidence"
  | "nonfinite";
