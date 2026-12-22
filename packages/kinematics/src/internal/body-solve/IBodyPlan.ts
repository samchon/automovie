import type { IBodySite } from "./IBodySite";

/** Keys that are solved together, and what each of their instants reads. */
export interface IBodyPlan {
  /** The unknown changes. Those of one site stand together, the left side of a jump first. */
  readonly keys: readonly IBodyPlan.IKey[];
  readonly readings: readonly IBodyPlan.IReading[];
  /** The pairs of changes whose difference is weighed. */
  readonly links: readonly IBodyPlan.ILink[];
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
  /** The change of an instant is that of one key. Its rate is a given part and a sum over the distances of keys. */
  export interface IReading {
    readonly reading: IBodySite.IReading;
    readonly key: number;
    readonly rate: Float64Array;
    readonly shares: readonly { readonly key: number; readonly weight: number }[];
  }
  export interface ILink {
    readonly time: number;
    readonly weight: number;
    /** Each is a key or a change that stays. */
    readonly before: number | Float64Array;
    readonly after: number | Float64Array;
  }
}
