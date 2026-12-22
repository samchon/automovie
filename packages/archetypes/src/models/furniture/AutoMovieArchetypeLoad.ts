import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LOAD_BANDS } from "../../internal/furniture-geometry/LOAD_BANDS";
import { LOAD_LIMIT } from "../../internal/furniture-geometry/LOAD_LIMIT";
import { LOAD_UNITS } from "../../internal/furniture-geometry/LOAD_UNITS";
import { createLoadArchetype } from "../../internal/furniture-geometry/createLoadArchetype";

/**
 * Constructs a crate or sack proxy with paired end grips and a stacking
 * surface.
 */
export namespace AutoMovieArchetypeLoad {
  /**
   * Build a floor-standing rectangular load with its length along X.
   *
   * Crate grip frames lie 0.03 metres below the top at each short end. Sack
   * grip frames use half height. `top` describes the solid upper face.
   *
   * @param params Kind, optional scene ID, measured box, mass and a crate's
   *   contents.
   * @param seed Optional stream identifier for this declaration.
   * @returns A load declaration with a separate payload.
   */
  export function create(
    params: AutoMovieArchetypeLoad.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLoad.Affordance,
    AutoMovieArchetypeLoad.Dimension
  > {
    return createLoadArchetype(params, seed);
  }

  /**
   * The kinds of load, each with its own geometry, grip height and mass rule:
   *
   * - `crate`: a rigid crate.
   * - `sack`: a filled sack.
   */
  export type Kind = "crate" | "sack";

  /** Load kinds accepted by `create`. */
  export const KINDS: readonly Kind[] = ["crate", "sack"];

  /** The greatest gross mass either kind admits, in kilograms. */
  export const LIMIT: number = LOAD_LIMIT;

  /**
   * `left` and `right` are the `+X` and `-X` end grips. `top` covers the
   * rectangular upper face.
   */
  export type Affordance = "left" | "right" | "top";

  /**
   * Length along X, height along Y and depth along Z in metres. `mass` is the
   * base crate or whole sack mass and `load` the contents, both in kilograms.
   */
  export type Dimension = "length" | "height" | "depth" | "mass" | "load";

  /** Metres for model extents and kilograms for the two masses. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LOAD_UNITS;

  /** A crate states its contents, and a sack is weighed filled. */
  export type IParams = ICrateParams | ISackParams;

  /** A crate, its tare and what it holds. */
  export interface ICrateParams extends ISharedParams {
    /** Selects the crate. */
    kind: "crate";

    /**
     * Mass of the contents in kilograms, zero for an empty crate. The crate and
     * its contents together weigh at most `LIMIT`.
     *
     * @minimum 0
     */
    load: number;
  }

  /** A filled sack, whose `mass` includes its contents. */
  export interface ISackParams extends ISharedParams {
    /** Selects the sack. */
    kind: "sack";

    /** Only zero is admitted: the contents are already in `mass`. */
    load?: number;
  }

  /** Where the load is declared, its measured box and its own mass. */
  interface ISharedParams {
    location: IAutoMovieCompilerLocation;
    length: number;
    height: number;
    depth: number;
    mass: number;

    /** Scene object ID, defaulting to `load`. */
    id?: string;
  }

  /** The bands by kind, empty since the author measures every dimension. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = LOAD_BANDS;
}
