import type { AutoMovieCoreGarmentFabric as Fabric } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/** Fixed elastic data for one compliant fit, shared across support changes. */
export interface ISkirtEnergy extends Skirt.IEquilibrium {
  readonly inverse: Float64Array;
  readonly potential?: Fabric.IPotential;
  readonly thickness?: number;
  /** Physical faces for the free material sweep on a hanger. */
  readonly sweep?: readonly number[];
  readonly springs: readonly { a: number; b: number; rest: number; stiffness: number }[];
}
