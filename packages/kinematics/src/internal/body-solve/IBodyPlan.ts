import type { IBodySite } from "./IBodySite";

/** Keys that are solved together, and the instants that read them. */
export interface IBodyPlan {
  /** The unknown changes. Those of one site stand together, the left side of a jump first. */
  readonly keys: readonly IBodyPlan.IKey[];
  readonly readings: readonly IBodyPlan.IReading[];
  /** The freedoms of the holds that are unknown as well. */
  readonly free: readonly string[];
}

/** Companion types of {@link IBodyPlan}. */
export namespace IBodyPlan {
  export interface IKey {
    readonly site: IBodySite;
    /** The change whose distance is weighed. */
    readonly base: Float64Array;
    /** The distance from it at which the solve begins. */
    readonly start: Float64Array;
    readonly weight: number;
  }
  /** One side of an instant, whose pose shows the change of one key. */
  export interface IReading {
    readonly reading: IBodySite.IReading;
    readonly key: number;
    /** Whether a change is asked for there even where every limit is kept. */
    readonly sought: boolean;
  }
}
