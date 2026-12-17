import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { checkGarmentLayerSweep } from "../internal/garment-layers/checkGarmentLayerSweep";
import { prepareGarmentLayers } from "../internal/garment-layers/prepareGarmentLayers";
import type { AutoMovieCoreGarmentContact as Contact } from "./AutoMovieCoreGarmentContact";

/** Directed contact between overlapping regions of separately posed sheets. */
export namespace AutoMovieCoreGarmentLayers {
  export interface ILayer {
    readonly id: string;
    /** Distance in metres from the mid-surface to either face. */
    readonly thickness: number;
    /** Coulomb coefficient. The more slippery material limits a pair. */
    readonly friction: number;
    /** Physical particles in the supplied XYZ arrays. */
    readonly count: number;
    /** A rigid shell drives its lining from outside. */
    readonly rigid?: boolean;
  }

  export interface IContact {
    readonly inner: string;
    readonly outer: string;
    /**
     * Local overlap on the driving layer, as outward physical triangle
     * indices. The inner layer drives unless the outer layer is rigid.
     */
    readonly triangles: readonly number[];
    /** Particles on the driven layer that may touch this region. */
    readonly particles: readonly number[];
    /** Held particles follow the same material point until detached. */
    readonly attached?: readonly number[];
  }

  /** Omit a removed garment. An empty map represents an empty hanger. */
  export type Positions = ReadonlyMap<string, ArrayLike<number>>;

  export interface IObservation {
    readonly inner: string;
    readonly outer: string;
    /** Smallest final surface gap in metres, null outside overlap. */
    readonly gap: number | null;
    /** Greatest tangential correction and remaining slip in metres. */
    readonly drag: number;
    readonly slip: number;
    readonly contacts: number;
  }

  export interface IFrame {
    readonly positions: ReadonlyMap<string, Float64Array>;
    readonly observations: readonly IObservation[];
  }

  /** Each moving sheet uses its physical particle indices after seam welding. */
  export interface ISweep extends Pick<
    Contact.ITrial,
    "wearer" | "timeTolerance" | "budget"
  > {
    readonly layers: readonly (Pick<ILayer, "id" | "thickness"> & { readonly motion: Contact.IMotion })[];
  }

  /**
   * Certify the final paths after local projection. Require the full
   * thickness within a sheet, both half-thicknesses between sheets
   * and one half-thickness against the skin. This two-sided check
   * needs separate evidence of intended layer order and patch coverage.
   */
  export function checkSweep(
    input: ISweep,
  ): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
    return checkGarmentLayerSweep(input);
  }

  export type Project = (
    predicted: Positions,
    previous?: Positions,
  ) => IAutoMovieResult<IFrame, IAutoMovieGeometryError, null>;

  /**
   * Order the supplied local contacts and bind their material parameters.
   *
   * Call the returned operation with the last accepted pose and the next
   * prediction. A newly added pair must start clear. Only the declared
   * vertex projections onto the named triangles are checked. Edge crossings,
   * unsampled intervals and contact outside those regions are unverified.
   */
  export function prepare(
    layers: readonly ILayer[],
    contacts: readonly IContact[],
  ): IAutoMovieResult<Project, IAutoMovieGeometryError, null> {
    return prepareGarmentLayers(layers, contacts);
  }
}
