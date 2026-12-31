import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";

/** One channel with the animation it belongs to. */
export interface IReadAnimationChannelProps {
  structure: IGltfStructure;
  channel: unknown;
  /** Place of the channel. */
  path: string;
  samplers: readonly unknown[];
  /** Place of the sampler list. */
  samplerPath: string;
  /** Key times (or refusal reason) by their accessor, read once for the clip. A read adds its own. */
  clocks: Map<unknown, number[] | string>;
  /** Properties that an earlier channel of the clip moves. A read adds its own. */
  moved: Set<string>;
  findings: IAutoMovieGltfInspection.IFinding[];
}
