import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

/** Bindings of one clip in destination order. */
export interface IGltfClipTargets {
  readonly name: string;
  readonly tracks: readonly {
    readonly binding: IAutoMovieFilmDeliveryPlan.IBinding;

    /** Whether keys only approach the track, which then has an error to bound. */
    readonly sampled: boolean;
  }[];
}
