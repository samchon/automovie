import type { IGltfChannelTarget } from "./IGltfChannelTarget";

/** A sampler applied to a single node property. */
export interface IGltfChannel {
  /** Sampler index within the animation. */
  readonly sampler: number;
  /** Node property affected. */
  readonly target: IGltfChannelTarget;
}
