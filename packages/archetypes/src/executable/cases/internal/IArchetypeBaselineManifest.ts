import type { IArchetypeCall } from "./IArchetypeCall";

/** What the package published when its migration began. */
export interface IArchetypeBaselineManifest {
  /** Revision that it was read at. */
  readonly commit: string;

  /** Every public call and export outside `models/garment/`. */
  readonly calls: readonly IArchetypeBaselineManifest.ICall[];
}

export namespace IArchetypeBaselineManifest {
  /** One public call with the choices it offered. */
  export interface ICall extends IArchetypeCall {
    readonly variants: readonly string[];
  }
}
