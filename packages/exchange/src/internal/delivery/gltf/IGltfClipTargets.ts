import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import type { IGltfOutput } from "./IGltfOutput";

/** Bindings of one clip in destination order, each with every property it can write. */
export interface IGltfClipTargets {
  readonly name: string;
  readonly snapshot: boolean;
  readonly tracks: {
    readonly binding: IAutoMovieFilmDeliveryPlan.IBinding;
    readonly outputs: readonly IGltfOutput[];

    /** Whether keys only approach the track, which then has an error to bound. */
    readonly sampled: boolean;

    /** Whether the file holds the track. The film compiler can leave one out. */
    written: boolean;
  }[];
}
