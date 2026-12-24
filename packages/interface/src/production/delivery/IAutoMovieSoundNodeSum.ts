import type { AutoMovieSoundNode } from "./AutoMovieSoundNode";

/** Several nodes at once. */
export interface IAutoMovieSoundNodeSum {
  /** Discriminator. */
  readonly type: "sum";

  /** The nodes that are added. An empty list is silent. */
  readonly inputs: readonly AutoMovieSoundNode[];
}
