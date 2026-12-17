import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentPlane } from "../internal/garment-equilibrium/IGarmentPlane";
import { equilibrateGarment } from "../internal/garment-equilibrium/equilibrateGarment";
import { garmentSkinPlanes } from "../internal/garment-equilibrium/garmentSkinPlanes";
import { inspectGarmentStep } from "../internal/garment-equilibrium/inspectGarmentStep";
import { prepareGarmentLimit } from "../internal/garment-equilibrium/prepareGarmentLimit";
import { prepareGarmentProjection } from "../internal/garment-equilibrium/prepareGarmentProjection";
import { prepareGarmentSweep } from "../internal/garment-equilibrium/prepareGarmentSweep";
import { settleGarment } from "../internal/garment-equilibrium/settleGarment";
import { visitGarmentStrain } from "../internal/garment-equilibrium/visitGarmentStrain";
import type { AutoMovieCoreGarmentFabric as Fabric } from "./AutoMovieCoreGarmentFabric";

/** Equilibrium of sewn sheets with prescribed supports, in metres and newtons. */
export namespace AutoMovieCoreGarmentEquilibrium {
  export type Result<T> = IAutoMovieResult<T, IAutoMovieGeometryError, null>;

  export interface IRequest {
    readonly topology: IAutoMovieGarmentTopology;
    readonly pattern: IAutoMovieGarmentPattern;
    readonly fabric: IAutoMovieGarmentFabric;
    /** Threaded world XYZ at each physical particle before relaxation. */
    readonly positions: ArrayLike<number>;
    /** Distinct physical particles fixed at their supplied positions. */
    readonly pins: readonly number[];
    readonly wearer: IAutoMovieGarmentWearer;
    /** Minimum skin to mid-surface gap, at least half the thickness. */
    readonly clearance: number;
    /** Origin for local coordinates and torque. */
    readonly origin: IAutoMovieVector3;
    /** Rest length setting the gravitational time sqrt(length / gravity). */
    readonly length: number;
    readonly steps: number;
    readonly iterations: number;
    /** Allowed residual speed over the gravitational time. */
    readonly speed: number;
    /** Maximum tensile extension per flat metre in any direction. */
    readonly stretch: number;
    /** Separate material law for a measured or explicit numerical extension constraint. */
    readonly inextensible?: { readonly limit: number; readonly source: string };
  }

  export interface IFit {
    readonly positions: Float64Array;
    readonly steps: number;
    readonly speed: number;
  }

  /** Refit actual skin witnesses until the final cloth can support its load. */
  export function settle(input: IRequest): Result<IFit> {
    return settleGarment(input);
  }

  export interface IPrediction {
    readonly order: number;
    readonly trial: Float64Array;
  }

  export type IOutcome =
    | { type: "restart"; face: number; steps: number }
    | { type: "refresh"; positions: Float64Array; prediction: IPrediction; steps: number }
    | { type: "rest"; reaction: number; contactReaction: number; speed: number; steps: number;
        balance: { force: number; moment: number; acceleration: number } };

  /** Elastic, inertial and unilateral inputs of one frozen support solve. */
  export interface IEnergy {
    readonly steps: number;
    readonly iterations: number;
    readonly speed: number;
    readonly inverse: Float64Array;
    readonly inertia?: { predicted: Float64Array; stiffness: Float64Array };
    readonly friction?: { gradient: Float64Array };
    readonly potential?: Fabric.IPotential;
    readonly thickness?: number;
    readonly projectStretch?: ReturnType<typeof prepareGarmentLimit>;
    readonly sweep?: readonly number[];
    readonly springs: readonly { a: number; b: number; rest: number; stiffness: number }[];
  }

  /** Shared operations for constitutive laws with their own assembly and support schedule. */
  export type IPlane = IGarmentPlane;
  export const solve = equilibrateGarment;
  export const planes = garmentSkinPlanes;
  export const inspectStep = inspectGarmentStep;
  export const prepareLimit = prepareGarmentLimit;
  export const prepareProjection = prepareGarmentProjection;
  export const prepareSweep = prepareGarmentSweep;
  export const visitStrain = visitGarmentStrain;
}
