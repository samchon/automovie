import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { RACKET_BANDS } from "../../../internal/racquet-geometry/RACKET_BANDS";
import { RACKET_HEAD_COLORS } from "../../../internal/racquet-geometry/RACKET_HEAD_COLORS";
import { RACKET_NAMES } from "../../../internal/racquet-geometry/RACKET_NAMES";
import { RACKET_PADEL_RIM_SEGMENTS } from "../../../internal/racquet-geometry/RACKET_PADEL_RIM_SEGMENTS";
import { RACKET_UNITS } from "../../../internal/racquet-geometry/RACKET_UNITS";
import { createRacketArchetype } from "../../../internal/racquet-geometry/createRacketArchetype";

/** Canonical producer and authoring contract for Racket. */
export namespace AutoMovieArchetypeRacket {
  /**
   * The kinds of racket, by sport: `tennis`, `badminton`, `squash`,
   * `tableTennis` (a paddle) and `padel`.
   */
  export type Kind =
    | "tennis"
    | "badminton"
    | "squash"
    | "tableTennis"
    | "padel";
  /**
   * The affordance ids:
   *
   * - `grip`: the handle, taken from `-Z`, its length along the racket.
   * - `throat`: the left solid arm of a split tennis throat, when present,
   *   taken from `-Z` with its length along the arm.
   * - `face`: the hitting face toward `+Z`, as wide and as long as the head, its
   *   `+X` across the head.
   * - `sweetSpot`: the head's centre on the racket's axis, its `+Y` along the
   *   racket.
   */
  export type Affordance = "grip" | "throat" | "face" | "sweetSpot";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the butt to the head's top.
   * - `headWidth`, `headLength`: the head across and along.
   * - `handleLength`: the handle from the butt.
   * - `gripDiameter`: the handle's.
   * - `mass`: kilograms.
   */
  export type Dimension = "thickness" | "neckRadius" | "rimWidth" | "length"
    | "headWidth"
    | "headLength"
    | "handleLength"
    | "gripDiameter"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    thickness: number;
    handleLength: number;
    /** Which racket. */
    kind: Kind;

    /** The model's id, unique in a scene; `racket` when absent. */
    id?: string;
  }

  /** A built racket, or the findings about its input. */
  export type IResult = IAutoMovieModelDeclaration<Affordance, Dimension>;

  /**
   * A tennis, badminton, squash or padel racket, or a table tennis bat.
   *
   * It stands along `+Y` from the butt of its handle at the origin to the top
   * of its head, the strung face toward `+Z`. `grip` is the handle a hand
   * closes on, `face` the strung surface that meets the ball, its `+Y` out of
   * the strings, and `sweetSpot` the head's centre on the racket's axis, its
   * `+Y` running along the racket toward the head's top: a swing carries
   * `sweetSpot` through the ball as its working point (`tip`) with `face`
   * leading as its edge (`edge`). A split tennis throat can also carry a
   * left support hand on the solid arm beside the opening.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.Draws within each free dimension's band. Omit for midpoints.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRacket.IParams,
    seed?: number,
  ): IResult {
    return createRacketArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = [
    "tennis",
    "badminton",
    "squash",
    "tableTennis",
    "padel",
  ];

  /** The readable name of each kind. */
  export const NAMES: Readonly<Record<Kind, string>> = RACKET_NAMES;

  /** Facets around the provisional padel head outline. */
  export const PADEL_RIM_SEGMENTS: number = RACKET_PADEL_RIM_SEGMENTS;

  /** Flat head colour by kind in sRGB. */
  export const HEAD_COLORS: Readonly<Record<Kind, string>> = RACKET_HEAD_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RACKET_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = RACKET_BANDS;
}
