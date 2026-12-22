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
 * Declares a piece of wet clay at one stage of throwing.
 *
 * Every stage has the same parts, sites and measurements, so an entity
 * movement can work one stage into the next through its `reshapes`. Give the
 * stages of one piece the same `mass`.
 */
export namespace AutoMovieArchetypeClayWorkpiece {
  /**
   * Declare the clay at the stage chosen by `kind`.
   *
   * The clay stands round about `+Y` with its base on the floor at the origin.
   * Set its `baseMount` on a potter's wheel head.
   *
   * @param params Source location, the required stage, optional scene ID and
   *   the measurements, metres and kilograms.
   * @param seed Compiler seed recorded with the draw.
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

  /**
   * The stages of throwing, in their order:
   *
   * - `mound`: a centred lump under a smooth dome. Its hollow is a pin's width.
   * - `opened`: a low thick ring the thumbs have opened.
   * - `cylinder`: the wall pulled up straight.
   * - `vessel`: the wall bellied out under a narrower rim.
   */
  export type Kind = "mound" | "opened" | "cylinder" | "vessel";

  /**
   * Places, the same at every stage:
   *
   * - `baseMount`: the underside, facing `-Y`.
   * - `outerWallLeft`: the widest place of the outer wall on the `+X` side,
   *   facing `+X`.
   * - `outerWallRight`: the same on the `-X` side, facing `-X`.
   * - `innerFloor`: the floor of the hollow, facing `+Y`.
   * - `innerRim`: the inner wall just below the rim on the `+X` side, facing
   *   `-X`.
   * - `rimTop`: the top of the rim on the `+X` side, facing `+Y`.
   */
  export type Affordance =
    | "baseMount"
    | "outerWallLeft"
    | "outerWallRight"
    | "innerFloor"
    | "innerRim"
    | "rimTop";

  /** Measurements of the clay, the same at every stage. */
  export type Dimension =
    | "baseDiameter"
    | "bellyDiameter"
    | "rimDiameter"
    | "floorDiameter"
    | "hollowDiameter"
    | "mouthDiameter"
    | "height"
    | "floorThickness"
    | "mass";

  /**
   * Source location, stage, optional scene ID and measurements:
   *
   * - `baseDiameter`, `bellyDiameter`, `rimDiameter`: the clay outside, at the
   *   wheel, at its widest and at its rim.
   * - `floorDiameter`, `hollowDiameter`, `mouthDiameter`: the hollow inside, on
   *   its floor, at the belly and at the rim.
   * - `height`: the rim above the wheel.
   * - `floorThickness`: the clay under the hollow.
   * - `mass`: the clay, kilograms.
   */
  export interface IParams extends Record<Dimension, number> {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Which stage of throwing. */
    kind: Kind;

    /** Scene object ID, defaulting to `clayWorkpiece`. */
    id?: string;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLAY_WORKPIECE_UNITS;

  /** No stage has a sourced range; every measurement is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = CLAY_WORKPIECE_BANDS;

  /**
   * One authored layout of the same lump at each stage.
   *
   * No piece of clay was measured. Pass it, or your own values, to
   * {@link create}.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Dimension, number>>>
  > = CLAY_WORKPIECE_REFERENCE;
}
