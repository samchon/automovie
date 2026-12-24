import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { RACKET_BANDS } from "../../../internal/racquet-geometry/RACKET_BANDS";
import { RACKET_HEAD_COLORS } from "../../../internal/racquet-geometry/RACKET_HEAD_COLORS";
import { RACKET_NAMES } from "../../../internal/racquet-geometry/RACKET_NAMES";
import { RACKET_PADEL_RIM_SEGMENTS } from "../../../internal/racquet-geometry/RACKET_PADEL_RIM_SEGMENTS";
import { RACKET_REFERENCE } from "../../../internal/racquet-geometry/RACKET_REFERENCE";
import { RACKET_UNITS } from "../../../internal/racquet-geometry/RACKET_UNITS";
import { createRacketArchetype } from "../../../internal/racquet-geometry/createRacketArchetype";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";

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
   * How a head joins its handle: two arms with an opening between them, or one
   * round shaft.
   */
  export type Throat = "split" | "shaft";

  /**
   * The affordance ids:
   *
   * - `grip`: the handle, taken from `-Z`, its length along the racket.
   * - `throat`: the left solid arm of a split throat, when present, taken from
   *   `-Z` with its length along the arm.
   * - `face`: the hitting face toward `+Z`, as wide and as long as the head, its
   *   `+X` across the head. On a strung head it lies on the strings, within the
   *   frame's depth.
   * - `sweetSpot`: the head's centre on the racket's axis, its `+Y` along the
   *   racket.
   */
  export type Affordance = "grip" | "throat" | "face" | "sweetSpot";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the butt to the head's top.
   * - `headWidth`, `headLength`: the head across and along. The compiler finds a
   *   published tennis racket's from its `headArea`, so state them for a specimen
   *   and for the other kinds.
   * - `headArea`: a published tennis racket's elliptic head, square metres.
   * - `handleLength`: the handle from the butt.
   * - `gripDiameter`, `gripCircumference`: the handle's width and its length once
   *   round. State either, and the compiler finds the other one.
   * - `mass`: kilograms.
   * - `thickness`: the head from face to face, a bat's with its rubbers.
   * - `rimWidth`: the frame between its outline and the strings, or the arms of
   *   a split throat.
   * - `neckRadius`: half of a split throat's foot across, or a shaft's radius;
   *   half the thickness where not given, except in tennis, which needs it.
   * - `shoulderAngle`: degrees from the handle's direction to where the head's
   *   oval leaves for the foot of a split throat or of a bat's blade.
   * - `stringGauge`: a string's thickness.
   * - `rubberThickness`: one rubber of a bat; a third of the thickness where not
   *   given.
   * - `holeDiameter`, `holePitch`: a padel racket's holes and their spacing.
   */
  export type AuthoredDimension = "thickness" | "neckRadius" | "rimWidth" | "length"
    | "headArea"
    | "headWidth"
    | "headLength"
    | "handleLength"
    | "gripDiameter"
    | "gripCircumference"
    | "mass"
    | "shoulderAngle"
    | "stringGauge"
    | "rubberThickness"
    | "holeDiameter"
    | "holePitch";

  /**
   * Every dimension: the free ones, and the widest and longest tennis head the
   * rules allow, `ruleWidth` and `ruleLength`, whose proportions its head keeps.
   */
  export type Dimension = AuthoredDimension | "ruleWidth" | "ruleLength";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<AuthoredDimension, number>> {
    location: IAutoMovieCompilerLocation;
    thickness: number;
    handleLength: number;
    /** Which racket. */
    kind: Kind;

    /**
     * Whether the sizes a maker publishes are drawn, as when absent, or the
     * author states each of them. A squash racket has none, so its author
     * states them all.
     */
    model?: "published" | "specimen";

    /**
     * How the head joins the handle: `split` in tennis and `shaft` in the other
     * kinds when absent. A table tennis bat has no throat.
     */
    throat?: Throat;

    /** Strings along the head; 16 in tennis, 22 in badminton and 14 in squash when absent. */
    mains?: number;

    /** Strings across the head; 19 in tennis, 21 in badminton and 18 in squash when absent. */
    crosses?: number;

    /** Holes from the middle of a padel racket's face to its outermost one, three when absent. */
    holeRings?: number;

    /** The model's id, unique in a scene; `racket` when absent. */
    id?: string;
  }

  /** A built racket, or the findings about its input. */
  export type IResult = IAutoMovieModelDeclaration<Affordance, Dimension>;

  /**
   * A tennis, badminton, squash or padel racket, or a table tennis bat.
   *
   * Tennis, badminton and squash rackets are strung frames, a bat is a blade
   * between two rubbers and a padel racket a pierced core.
   *
   * It stands along `+Y` from the butt of its handle at the origin to the top
   * of its head, the strung face toward `+Z`. `grip` is the handle a hand
   * closes on, `face` the strung surface that meets the ball, its `+Y` out of
   * the strings, and `sweetSpot` the head's centre on the racket's axis, its
   * `+Y` running along the racket toward the head's top: a swing carries
   * `sweetSpot` through the ball as its working point (`tip`) with `face`
   * leading as its edge (`edge`). A split throat can also carry a
   * left support hand on the solid arm beside the opening.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRacket.IParams,
    seed?: number,
  ): IResult {
    return createRacketArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    tennis: true,
    badminton: true,
    squash: true,
    tableTennis: true,
    padel: true,
  });

  /** The readable name of each kind. */
  export const NAMES: Readonly<Record<Kind, string>> = RACKET_NAMES;

  /** Facets around a padel racket's head outline. */
  export const PADEL_RIM_SEGMENTS: number = RACKET_PADEL_RIM_SEGMENTS;

  /** Flat head colour by kind in sRGB. */
  export const HEAD_COLORS: Readonly<Record<Kind, string>> = RACKET_HEAD_COLORS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RACKET_UNITS;

  /** The band of each dimension a maker publishes, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = RACKET_BANDS;

  /** What a racket measures where neither its author nor a maker says, by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = RACKET_REFERENCE;
}
