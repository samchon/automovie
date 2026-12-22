import type { AutoMovieFacialControlChannel } from "@automovie/interface";

/** Display weights and the matching rig deltas, expression bindings first. */
export interface IExpressionChannels {
  weights: Map<string, number>;
  joints: number[];

  /** The listed channels that this face can show in no way. */
  unmapped: readonly AutoMovieFacialControlChannel[];
}
