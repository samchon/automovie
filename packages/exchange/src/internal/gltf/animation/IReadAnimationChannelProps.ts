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
  /** Resolve this take's clock from the import's accessor cache. */
  clock: (input: unknown, path: string) => number[];
  take: number;
  /** Properties that an earlier channel of the clip moves. A read adds its own. */
  moved: Set<string>;
  findings: IAutoMovieGltfInspection.IFinding[];
}
