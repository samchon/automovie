import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { CLAY_WORKPIECE_BANDS } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_BANDS";
import { CLAY_WORKPIECE_REFERENCE } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_REFERENCE";
import { CLAY_WORKPIECE_UNITS } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_UNITS";
import { createClayWorkpieceArchetype } from "../../../internal/clay-workpiece/createClayWorkpieceArchetype";

/**
 * Declares a piece of wet clay to set on a wheel head: a centred mound or a
 * thrown vessel. The clay keeps its authored shape; no forming is declared.
 */
export namespace AutoMovieArchetypeClayWorkpiece {
  /**
   * Declare one clay workpiece chosen by `kind`.
   *
   * The clay stands round about `+Y` with its base on the floor at the origin.
   * Set its `baseMount` on a potter's wheel head.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres and kilograms.
   * @param seed Compiler seed for any optional measurement.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeClayWorkpiece.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeClayWorkpiece.Affordance,
    AutoMovieArchetypeClayWorkpiece.Dimension
  > {
    return createClayWorkpieceArchetype(params, seed);
  }

  /** The two forms of clay. */
  export type Kind = "mound" | "vessel";

  /**
   * Places:
   *
   * - `baseMount`: the underside, facing `-Y`.
   * - `outerWallLeft`: the widest place of the outer wall on the `+X` side,
   *   facing `+X`.
   * - `outerWallRight`: the same on the `-X` side, facing `-X`.
   * - `rimTop`: a mound's crown, or the top of a vessel's rim on the `+X` side,
   *   facing `+Y`.
   * - `innerRim`: a vessel's inner wall just below the rim on the `+X` side,
   *   facing `-X`. A mound has none.
   */
  export type Affordance =
    | "baseMount"
    | "outerWallLeft"
    | "outerWallRight"
    | "innerRim"
    | "rimTop";

  /** Measurements of the mound. */
  export type MoundDimension =
    | "baseDiameter"
    | "bellyDiameter"
    | "height"
    | "mass";

  /** Measurements of the vessel. */
  export type VesselDimension =
    | "baseDiameter"
    | "bellyDiameter"
    | "rimDiameter"
    | "height"
    | "wallThickness"
    | "floorThickness"
    | "mass";

  /** Every measurement of the clay. */
  export type Dimension = MoundDimension | VesselDimension;

  /** Source location, optional scene ID and mound measurements. */
  export interface IMoundParams extends Record<MoundDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which form of clay. */
    kind: "mound";

    /** Scene object ID, defaulting to `clayWorkpiece`. */
    id?: string;
  }

  /** Source location, optional scene ID and vessel measurements. */
  export interface IVesselParams extends Record<VesselDimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which form of clay. */
    kind: "vessel";

    /** Scene object ID, defaulting to `clayWorkpiece`. */
    id?: string;
  }

  /** Parameters of any clay workpiece. */
  export type IParams = IMoundParams | IVesselParams;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLAY_WORKPIECE_UNITS;

  /** No kind has a sourced range; every measurement is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = CLAY_WORKPIECE_BANDS;

  /**
   * One authored layout for each form. No piece of clay was measured.
   * Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    mound: Readonly<Record<MoundDimension, number>>;
    vessel: Readonly<Record<VesselDimension, number>>;
  }> = CLAY_WORKPIECE_REFERENCE;
}
