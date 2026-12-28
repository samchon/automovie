import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { GOLF_CLUB_BANDS } from "../../../internal/sport-implements/GOLF_CLUB_BANDS";
import { GOLF_CLUB_REFERENCE } from "../../../internal/sport-implements/GOLF_CLUB_REFERENCE";
import { GOLF_CLUB_UNITS } from "../../../internal/sport-implements/GOLF_CLUB_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { createGolfClubArchetype } from "../../../internal/sport-implements/createGolfClubArchetype";
import { detailGolfClub } from "../../../internal/sport-implements/detailGolfClub";
import { declareGolfClubPart } from "../../../internal/sport-parts/declareGolfClubPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A golf club: a driver, an iron or a putter. */
export namespace AutoMovieArchetypeGolfClub {
  /**
   * The kinds:
   *
   * - `driver`: a driver.
   * - `iron`: a mid iron, a 7-iron.
   * - `putter`: a putter.
   */
  export type Kind = "driver" | "iron" | "putter";

  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from `-Z`, its length along the shaft.
   * - `primaryGrip`, `supportGrip`: the adjacent single-hand halves, nearest
   *   the clubhead and butt respectively.
   * - `face`: the striking face toward `+Z`, its `+X` toward the heel, on the
   *   player's side.
   * - `head`: the head's centre, its `+Y` down the shaft's line out of the club.
   */
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face" | "head";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `headWidth`: the head from heel to toe.
   * - `headDepth`: the head from the face to the back, at half its height.
   * - `headHeight`: the head from the sole to the top.
   * - `shaftDiameter`: the shaft's.
   * - `gripDiameter`, `gripLength`: the grip's.
   * - `mass`: kilograms.
   * - a {@link Shape} or what is {@link Derived} from them.
   */
  export type Dimension =
    | Shape
    | Derived
    | "headWidth"
    | "headDepth"
    | "headHeight"
    | "shaftDiameter"
    | "gripDiameter"
    | "gripLength"
    | "mass";

  /**
   * The figures the author may leave out of a club of a kind, metres unless stated:
   *
   * - `length`: from the heel's foot to the grip's end. A driver's and a putter's
   *   is drawn, and an iron's is the reference's.
   * - `loft`: how far the face leans back from upright, degrees.
   * - `lie`: the angle between the shaft and the sole on the player's side,
   *   degrees; 90 stands the shaft square to the sole.
   * - `hoselDiameter`, `hoselLength`: the socket on the head that takes the shaft,
   *   and how far it rises over the head.
   */
  export type Shape =
    | "length"
    | "loft"
    | "lie"
    | "hoselDiameter"
    | "hoselLength";

  /**
   * What follows: how far the sole turns from square to the shaft and the loft
   * from flat, degrees, and how far the face climbs and falls back.
   */
  export type Derived =
    | "lean"
    | "loftRest"
    | "faceRise"
    | "faceRun"
    | "setback";

  /** What such a figure is, by kind, where the author states none. */
  export const REFERENCE = {
    driver: {
      ...GOLF_CLUB_REFERENCE.driver,
      headDensity: 2,
      shaftDiameter: 0.013,
      headHeight: 0.06,
      gripLength: 0.2667,
      gripDiameter: 0.024,
      mass: 0.29,
      headWidth: 0.11,
      headDepth: 0.1,
    },
    iron: {
      ...GOLF_CLUB_REFERENCE.iron,
      headDensity: 2,
      shaftDiameter: 0.013,
      headHeight: 0.05,
      gripLength: 0.2667,
      gripDiameter: 0.024,
      mass: 0.4,
      headWidth: 0.075,
      headDepth: 0.02,
    },
    putter: {
      ...GOLF_CLUB_REFERENCE.putter,
      headDensity: 2,
      shaftDiameter: 0.013,
      headHeight: 0.03,
      gripLength: 0.2667,
      gripDiameter: 0.024,
      mass: 0.5,
      headWidth: 0.1,
      headDepth: 0.025,
    },
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `head`: the color of its `kind` stands before that of `COLORS`.
   * - `shaft`: the shaft and the hosel.
   * - `grip`: the grip.
   */
  export type Colored = "head" | "shaft" | "grip";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.golfClub;

  /**
   * The parameters: the club's measured head, shaft and grip, and its angles.
   *
   * A club without a `kind` is its author's own, such as a wedge or a wood, and its
   * `length`, `loft` and `hoselLength` are then required.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, Derived>, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    headDensity: number;
    shaftDiameter: number;
    headHeight: number;
    gripLength: number;
    gripDiameter: number;
    mass: number;
    headWidth: number;
    headDepth: number;
    /** Which club; its author's own when absent. */
    kind?: Kind;

    /**
     * The head's back: `upright` behind a body such as a driver's, or `leaning` along
     * the face as a blade's; the kind's when absent, and `leaning` without one.
     */
    back?: "upright" | "leaning";

    /** Whose club, by the hand that is lower on the grip; `right` when absent. */
    hand?: "right" | "left";

    /** The model's id, unique in a scene; `golfClub` when absent. */
    id?: string;
  }

  /**
   * A golf club: a driver, an iron or a putter.
   *
   * It stands on its head at the origin, the shaft straight up along `+Y` to the
   * grip's end, its face toward `+Z` and the head's toe toward `-X`, or `+X` for
   * a left-handed club. A club of a stated lie stands on its toe so, and its sole
   * lies flat once the shaft leans toward the player by what the lie leaves of a
   * right angle. `grip` is the grip both hands close on; `face` the striking
   * face, its `+Y` out of it and up by the loft; `head` the head's centre, its
   * `+Y` running out of the club down the shaft's line, the point a swing
   * carries through the ball with `face` leading.
   *
   * Use `detail: "high"` for a head rounded from heel to toe, a ferrule and a ringed grip.
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGolfClub.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGolfClub.Affordance,
    AutoMovieArchetypeGolfClub.Dimension
  > {
    const { detail, ...club } = params;
    const hollow = (club.back ??
      (club.kind === "driver" ? "upright" : "leaning")) ===
      "upright";
    return detailGolfClub(createGolfClubArchetype(club, seed), detail, hollow);
  }

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GOLF_CLUB_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = GOLF_CLUB_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      driver: true,
      iron: true,
      putter: true,
    }),
  } as const;

  /** A club that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<
        Partial<Record<Exclude<Dimension, Derived | "mass">, PartMeasure>>
      > {
    /** The club whose sizes stand where none is stated; `driver` when absent. */
    readonly kind?: Kind;

    /** The head's back, as in {@link IParams}; that of its `kind` when absent. */
    readonly back?: "upright" | "leaning";

    /** Whose club, by the hand that is lower on the grip; `right` when absent. */
    readonly hand?: "right" | "left";

    /** The whole club, kilograms; that of {@link REFERENCE} when absent. */
    readonly massKg?: PartMeasure;

    /**
     * The head alone, kilograms; 0.2 for a driver, 0.27 for an iron and 0.35 for a putter when
     * absent, estimated.
     */
    readonly headKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a golf club as one part that stands on its head over `base`, its shaft along `+Y`
   * and its face toward `+Z`, as {@link create} describes it.
   *
   * A club whose lie leans its sole stands on the toe, with the heel over it. Its sites are
   * those of {@link Affordance}.
   *
   * @param params The kind and any size in place of {@link REFERENCE} or of the middle of
   *   {@link BANDS}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareGolfClubPart(params);
  }
}
