import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionTransformChannel,
} from "@automovie/interface";

import type { IMotionBoundResources } from "./IMotionBoundResources";
import type { IMotionObservation } from "./IMotionObservation";
import type { IMotionResources } from "./IMotionResources";

/** Facts already consumed by a single block activation. */
export interface IMotionObservations {
  readonly input: (name: string, token: object, generation?: number) => void;
  /** Look up a completed slot without requesting it or running a reader. */
  readonly read: (slot: number) => IMotionObservation | undefined;
  /** Record an actually consumed scalar or cut from an ancestor activation. */
  readonly forward: (
    name: string,
    source: IMotionObservation | undefined,
    cut?: number,
  ) => void;
  readonly result: (
    slot: number, version?: number, interval?: IAutoMovieMotionInterval, instant?: number,
    channel?: IAutoMovieMotionTransformChannel,
  ) => void;
  /** An executed impact slot proved that there was no contact. */
  readonly miss: (slot: number) => void;
  /** A refused outcome suppresses every guarded consumer of this slot. */
  readonly refuse: (slot: number) => void;
  readonly bind: (
    resources: IMotionResources,
    slot: number,
    fields?: ReadonlySet<string>,
  ) => IMotionBoundResources;
}
