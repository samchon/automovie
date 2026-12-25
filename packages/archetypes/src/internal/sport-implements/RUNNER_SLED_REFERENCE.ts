import type { AutoMovieArchetypeRunnerSled } from "../../models/sport/equipment/AutoMovieArchetypeRunnerSled";

/** What a runner sled measures where its author says nothing; estimated. */
export const RUNNER_SLED_REFERENCE: Readonly<
  Record<AutoMovieArchetypeRunnerSled.Shape, number>
> = {
  kneeInset: 0.17,
  steer: 5,
};
