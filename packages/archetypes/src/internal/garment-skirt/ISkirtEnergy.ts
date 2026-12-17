import type { AutoMovieCoreGarmentFabric as Fabric } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtFriction } from "./ISkirtFriction";
import type { prepareSkirtLimit } from "./prepareSkirtLimit";

/** Fixed elastic data for one compliant fit, shared across support changes. */
export interface ISkirtEnergy extends Skirt.IEquilibrium {
  readonly friction?: ISkirtFriction;
  readonly inverse: Float64Array;
  readonly inertia?: { predicted: Float64Array; stiffness: Float64Array };
  readonly potential?: Fabric.IPotential;
  readonly thickness?: number;
  readonly limits?: Skirt.ILimits;
  readonly inextensible?: Skirt.IMaterialSettings["inextensible"];
  readonly projectStretch?: ReturnType<typeof prepareSkirtLimit>;
  /** Physical faces for continuous orientation and self-contact. */
  readonly sweep?: readonly number[];
  readonly springs: readonly { a: number; b: number; rest: number; stiffness: number }[];
}
