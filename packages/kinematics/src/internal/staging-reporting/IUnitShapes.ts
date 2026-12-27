import type {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { ISolidUnit } from "./ISolidUnit";

/** The solids of units as distances need them, for however many times and movements. */
export interface IUnitShapes {
  /** One unit as a link that nothing carries, prepared once. */
  readonly shapeOf: (
    unit: ISolidUnit,
  ) => AutoMoviePhysicsClearancePreparing.IPrepared;

  /** Prove distances over links with such solids. What a proof reads of them is made once too. */
  readonly proveOver: ReturnType<typeof AutoMoviePhysicsClearanceProof.prepare>;
}
