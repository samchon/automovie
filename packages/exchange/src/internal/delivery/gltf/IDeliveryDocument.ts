import type { IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

/** Destination identities recorded before any animation stream is packed. */
export interface IDeliveryDocument {
  readonly entryId: string;
  readonly accessors: number;
  readonly views: number;
  readonly clips: readonly {
    readonly name: string;
    readonly snapshot: boolean;
    readonly bindings: readonly IAutoMovieFilmDeliveryPlan.IBinding[];
  }[];
}
