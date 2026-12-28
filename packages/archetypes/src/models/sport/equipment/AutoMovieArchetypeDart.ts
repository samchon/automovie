import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { DART_BUILD } from "../../../internal/dart/DART_BUILD";
import { DART_COLORS } from "../../../internal/dart/DART_COLORS";
import { DART_DRESS } from "../../../internal/dart/DART_DRESS";
import { DART_REFERENCE } from "../../../internal/dart/DART_REFERENCE";
import { DART_UNITS } from "../../../internal/dart/DART_UNITS";
import { createDartArchetype } from "../../../internal/dart/createDartArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareDartPart } from "../../../internal/sport-parts/declareDartPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a dart that is thrown at a dartboard. */
export namespace AutoMovieArchetypeDart {
  /**
   * A steel-tipped dart.
   *
   * It stands along `+Y` from the end of its flight at the origin to its point:
   * a stem with four vanes, the barrel the fingers hold and the needle that
   * sticks. {@link AutoMovieArchetypeTarget} declares the board.
   *
   * Use `detail: "high"` for a barrel with rings for the fingers and a screwed stem.
   *
   * @param params The sizes, build and colors that the author states.
   * @param seed No dimension is drawn; kept for a caller that seeds every model.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeDart.IParams = {},
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDart.Affordance,
    AutoMovieArchetypeDart.Dimension
  > {
    const { detail, ...dart } = params;
    return dressModel(createDartArchetype(dart, seed), detail, DART_DRESS);
  }

  /**
   * The affordance ids:
   *
   * - `grip`: the barrel, pinched round its length.
   * - `tip`: the needle's tip, `+Y` out of the dart.
   * - `tail`: the stem's rear end at the origin, `+Y` out of it.
   */
  export type Affordance = "grip" | "tip" | "tail";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the stem's rear end to the point.
   * - `pointLength`: the needle ahead of the barrel.
   * - `barrelLength`, `barrelDiameter`: the barrel.
   * - `flightWidth`: across two vanes that lie opposite each other.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "pointLength"
    | "barrelLength"
    | "barrelDiameter"
    | "flightWidth"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DART_UNITS;

  /** What a dimension is where the author states none. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = DART_REFERENCE;

  /** How a dart is made, beside its sizes. */
  export interface IBuild {
    /** Diameter of the needle, of the barrel's. */
    needle: number;

    /** Diameter of the stem, of the barrel's. */
    stem: number;

    /** The four vanes. */
    flight: IFlight;
  }

  /** The vanes of a dart, each the same. */
  export interface IFlight {
    /** Their length along the stem, of the flight's width. */
    long: number;

    /** Their thickness, of the flight's width. */
    thick: number;

    /**
     * The corners of a vane's free edge from the rear end to the front.
     *
     * @minItems 1
     */
    edge: readonly ICorner[];
  }

  /** One corner of a vane. */
  export interface ICorner {
    /** How far it lies out of the stem's middle, of half the flight's width. */
    out: number;

    /** How far it lies ahead of the rear end, of the vane's length. */
    up: number;
  }

  /** The build of a dart whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = DART_BUILD;

  /** What has a color of its own. */
  export type Colored = "point" | "barrel" | "stem" | "flight";

  /** The color of each where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = DART_COLORS;

  /** The parameters, all of which may be left out. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `dart` when absent. */
    id?: string;

    /** What the dart is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A dart as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly build?: Partial<IBuild>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a steel-tipped dart as one part standing from `tail` at `base` to `tip`.
   *
   * `grip` is the barrel, `tip` the needle point and `tail` the rear of the stem.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareDartPart(params);
  }
}
