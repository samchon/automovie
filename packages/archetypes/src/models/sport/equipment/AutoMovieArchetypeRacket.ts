import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { RACKET_BANDS } from "../../../internal/racquet-geometry/RACKET_BANDS";
import { RACKET_MODELS } from "../../../internal/racquet-geometry/RACKET_MODELS";
import { RACKET_REFERENCE } from "../../../internal/racquet-geometry/RACKET_REFERENCE";
import { RACKET_UNITS } from "../../../internal/racquet-geometry/RACKET_UNITS";
import { createRacketArchetype } from "../../../internal/racquet-geometry/createRacketArchetype";
import { detailRacket } from "../../../internal/racquet-geometry/detailRacket";
import { declareRacketPart } from "../../../internal/sport-parts/declareRacketPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a racket or a table tennis bat. */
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
   * How a head is built: strings across a frame (`strung`), a wooden `blade` between
   * two rubbers, or a pierced `core`.
   */
  export type Build = "strung" | "blade" | "core";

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
   * - `length`: from the butt to the head's top; a bat's is its head and its handle
   *   when absent.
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
   *   half the thickness of a shaft where not given, and required of a split throat.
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
   * The parameters: the sport or the build, and any free dimension the author states.
   *
   * A racket without a `kind` is its author's own, such as a paddle or a historic
   * racket. No rule bounds it, and each size without a reference is then required.
   */
  export interface IParams
    extends
      Partial<Record<AuthoredDimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "handle" | "throat" | "frame" | "strings" | "blade" | "frontRubber" | "backRubber" | "core",
      string
    >>>;
    thickness: number;
    handleLength: number;
    /** The sport it is made for; none when absent. */
    kind?: Kind;

    /** How the head is built; as its sport has it when absent, and `strung` without one. */
    build?: Build;

    /**
     * Whether the sizes a maker publishes are drawn, as when absent, or the
     * author states each of them. A squash racket has none, so its author
     * states them all.
     */
    model?: "published" | "specimen";

    /**
     * How the head joins the handle: `split` in tennis and `shaft` in any other
     * racket when absent. A blade has no throat.
     */
    throat?: Throat;

    /** Strings along the head; 22 in badminton, 14 in squash and 16 elsewhere when absent. */
    mains?: number;

    /** Strings across the head; 21 in badminton, 18 in squash and 19 elsewhere when absent. */
    crosses?: number;

    /** Holes from the middle of a pierced core to its outermost one, three when absent. */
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
   * `+Y` running along the racket toward the head's top, the point a swing
   * carries through the ball with `face` leading. A split throat can also carry
   * a left support hand on the solid arm beside the opening.
   *
   * Use `detail: "high"` for a wound grip with a butt cap, or the scales of a bat, and for
   * the round of the frame, the blade's edge or the core's.
   *
   * @param params The sport or the build, and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeRacket.IParams,
    seed?: number,
  ): IResult {
    const { detail, ...racket } = params;
    return detailRacket(createRacketArchetype(racket, seed), racket, detail);
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RACKET_UNITS;

  /** The figures of the one product read of each kind. */
  export const MODELS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = RACKET_MODELS;

  /** The range of each dimension that a maker or a rule gives one, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = RACKET_BANDS;

  /** What a racket measures where neither its author nor a maker says, by kind. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    tennis: {
      ...RACKET_REFERENCE.tennis,
      thickness: 0.024,
      handleLength: 0.185,
      neckRadius: 0.009,
      rimWidth: 0.011,
    },
    badminton: {
      ...RACKET_REFERENCE.badminton,
      thickness: 0.008,
      handleLength: 0.2,
    },
    squash: {
      ...RACKET_REFERENCE.squash,
      thickness: 0.02,
      handleLength: 0.19,
      length: 0.68,
      headWidth: 0.205,
      headLength: 0.265,
      mass: 0.165,
      gripDiameter: 0.032,
    },
    tableTennis: {
      ...RACKET_REFERENCE.tableTennis,
      thickness: 0.012,
      handleLength: 0.1,
      mass: 0.18,
    },
    padel: {
      ...RACKET_REFERENCE.padel,
      thickness: 0.038,
      handleLength: 0.15,
      headWidth: 0.215,
      headLength: 0.265,
      gripDiameter: 0.032,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      tennis: true,
      badminton: true,
      squash: true,
      tableTennis: true,
      padel: true,
    }),
  } as const;

  /** A racket or paddle as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass" | "headArea">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly build?: Build;
    readonly throat?: Throat;
    readonly holeRings?: number;
    readonly massKg?: PartMeasure;
    readonly colors?: IParams["colors"];
  }

  /**
   * Declare a racket or table tennis bat as one part standing on its butt at `base`.
   *
   * Exposes `grip`, `face`, `sweetSpot` and, on a split throat, `throat`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRacketPart(params);
  }
}
