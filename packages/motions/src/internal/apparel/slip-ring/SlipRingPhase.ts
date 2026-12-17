/** The ring's instants; `strokeStart` is also announced as `ready`. */
export type SlipRingPhase =
  | "lead"
  | "approach"
  | "strokeStart"
  | "strokeEnd"
  | "relax"
  | "release";
