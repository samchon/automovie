import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CLAY_WORKPIECE_BANDS } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_BANDS";
import { CLAY_WORKPIECE_PROFILES } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_PROFILES";
import { CLAY_WORKPIECE_REFERENCE } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_REFERENCE";
import { CLAY_WORKPIECE_UNITS } from "../../../internal/clay-workpiece/CLAY_WORKPIECE_UNITS";
import { createClayWorkpieceArchetype } from "../../../internal/clay-workpiece/createClayWorkpieceArchetype";
import { declareClayWorkpiecePart } from "../../../internal/household-parts/declareClayWorkpiecePart";

/**
 * Declares a piece of wet clay at one stage of throwing, or worked through several.
 *
 * One model takes the stages after its own in `later`, and its channel `worked` then
 * goes from 0, its own stage, by 1 to each next one. Every stage has the same parts, sites
 * and measurements, so an entity movement can also work one model into another through its
 * `reshapes`. Give the models of one piece the same `mass`.
 */
export namespace AutoMovieArchetypeClayWorkpiece {
  /**
   * Declare the clay at the stage chosen by `kind`.
   *
   * The clay stands round about `+Y` with its base on the floor at the origin.
   * Set its `mount` on a potter's wheel head.
   *
   * @param params Source location, the required stage, optional scene ID and
   *   the measurements, metres and kilograms.
   * @param seed Decides nothing here, since no size is drawn.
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
   * - `mount`: the underside, facing `-Y`.
   * - `leftOuterWall`: the widest place of the outer wall on the `+X` side,
   *   facing `+X`.
   * - `rightOuterWall`: the same on the `-X` side, facing `-X`.
   * - `inside`: the floor of the hollow, facing `+Y`.
   * - `innerEdge`: the inner wall just below the rim on the `+X` side, facing
   *   `-X`.
   * - `rimTop`: the top of the rim on the `+X` side, facing `+Y`.
   */
  export type Affordance =
    | "mount"
    | "leftOuterWall"
    | "rightOuterWall"
    | "inside"
    | "innerEdge"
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
    location?: IAutoMovieCompilerLocation;

    /** Which stage of throwing. */
    kind: Kind;

    /** Scene object ID, defaulting to `clayWorkpiece`. */
    id?: string;

    /** What the wall is drawn to, over the stage's {@link PROFILES}. */
    profile?: Partial<IProfile>;

    /** Colour of the clay, as `#rrggbb`. */
    color?: string;

    /**
     * The stages it is worked into after its own, in their order. The clay's mass stays,
     * and the places of the hands go along. Absent, it keeps its form.
     */
    later?: readonly IStage[];
  }

  /** One later stage of the same piece. */
  export interface IStage extends Record<Exclude<Dimension, "mass">, number> {
    /** Which stage of throwing, which gives the wall its profile. */
    kind: Kind;

    /** What the wall is drawn to, over the stage's {@link PROFILES}. */
    profile?: Partial<IProfile>;
  }

  /**
   * The profile of the wall.
   *
   * Every stage has the same number of rows, so that one stage can be worked
   * into the next.
   */
  export interface IProfile {
    /** Where the wall is widest, of its height above the floor. */
    belly: number;

    /**
     * The wall under its belly: `up` a share of the way to the belly, `into` how
     * far the diameters have gone from the base's to the belly's.
     */
    foot: readonly [IRow, IRow];

    /**
     * The wall above its belly: `up` a share of the wall's height, `into` how far
     * the diameters have gone from the belly's to the rim's. The first row stands
     * above `belly`, so a raised belly needs its own shoulder.
     */
    shoulder: readonly [IRow, IRow, IRow, IRow];

    /** How far the lip is rounded on each side, of the wall. */
    round: number;
  }

  /** One row of a profile. */
  export interface IRow {
    readonly up: number;
    readonly into: number;
  }

  /**
   * The profile of each stage whose author states none: a dome, a bowl, a
   * cylinder and a pot. All of them are estimates.
   */
  export const PROFILES: Readonly<Record<Kind, IProfile>> =
    CLAY_WORKPIECE_PROFILES;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLAY_WORKPIECE_UNITS;

  /** No stage has a sourced range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = CLAY_WORKPIECE_BANDS;

  /**
   * One layout of the same lump at each stage.
   *
   * Its sizes are estimates that an author can state over. Pass it, or your own
   * values, to {@link create}.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<Dimension, number>>>
  > = CLAY_WORKPIECE_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      mound: true,
      opened: true,
      cylinder: true,
      vessel: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a clay workpiece is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which stage of {@link REFERENCE} it starts at; `mound` when absent. */
    readonly kind?: Kind;

    /** Mass of the clay, kilograms. Absent, that of {@link REFERENCE} or by wet clay density. */
    readonly kg?: number;

    /** What the wall is drawn to, over the stage's {@link PROFILES}. */
    readonly profile?: Partial<IProfile>;

    /** Colour of the clay, as `#rrggbb`. */
    readonly color?: string;

    /**
     * Subsequent stages worked into via control `worked`. A stretch keeps the
     * profile and the volume at the midpoint and end of the draw. Between
     * those stations the wall and the hand sites interpolate linearly.
     */
    readonly later?: readonly (IStage | { readonly stretchTo: PartMeasure })[];
  }

  /**
   * Declare wet clay at a throwing stage standing on the origin along `+Y`.
   *
   * It exposes `mount`, `leftOuterWall`, `rightOuterWall`, `inside`, `innerEdge` and `rimTop`,
   * plus the forming control `worked` when `later` is supplied.
   *
   * @param params The stage and what differs from its {@link REFERENCE}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareClayWorkpiecePart(params, REFERENCE);
  }
}
