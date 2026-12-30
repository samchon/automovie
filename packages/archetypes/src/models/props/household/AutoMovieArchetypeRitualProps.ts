import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareIncenseBurnerPart } from "../../../internal/household-parts/declareIncenseBurnerPart";
import { declareIncenseStickPart } from "../../../internal/household-parts/declareIncenseStickPart";
import { declareMeditationCushionPart } from "../../../internal/household-parts/declareMeditationCushionPart";
import { declarePrayerMatPart } from "../../../internal/household-parts/declarePrayerMatPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import { RITUAL_PROPS_BANDS } from "../../../internal/ritual-props/RITUAL_PROPS_BANDS";
import { RITUAL_PROPS_BUILDS } from "../../../internal/ritual-props/RITUAL_PROPS_BUILDS";
import { RITUAL_PROPS_COLORS } from "../../../internal/ritual-props/RITUAL_PROPS_COLORS";
import { RITUAL_PROPS_REFERENCE } from "../../../internal/ritual-props/RITUAL_PROPS_REFERENCE";
import { RITUAL_PROPS_UNITS } from "../../../internal/ritual-props/RITUAL_PROPS_UNITS";
import { createRitualPropsArchetype } from "../../../internal/ritual-props/createRitualPropsArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Declares props of contemplative practice: a meditation cushion, a prayer
 * mat, a stick of incense and an incense burner.
 */
export namespace AutoMovieArchetypeRitualProps {
  /**
   * Declare one prop chosen by `kind`.
   *
   * The cushion, mat and burner stand on the floor at the origin with `+Z` to
   * the front. The mat's length runs along `+Z`, its near end at `-Z`. The
   * incense stick stands along `+Y` from its bare end. The cushion's form is its
   * unloaded one, and how far it sinks under a sitter is what `squeeze` in
   * {@link IMeditationCushionParams} states.
   *
   * @param params Source location, the required kind, optional scene ID and
   *   that kind's measurements, metres and kilograms.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRitualProps.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRitualProps.Affordance,
    AutoMovieArchetypeRitualProps.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createRitualPropsArchetype(own, seed),
      detail,
      PROP_DETAILS.incenseBurner,
    );
  }

  /** The four props. */
  export type Kind =
    | "meditationCushion"
    | "prayerMat"
    | "incenseStick"
    | "incenseBurner";

  /**
   * Places:
   *
   * - `seat`: the cushion's top, a seat whose front edge faces `+Z`.
   * - `top`: the whole of the mat's top, facing `+Y`.
   * - `kneeZone`, `palmZone`, `foreheadZone`: places on the mat, facing `+Y`,
   *   measured from its `-Z` end, each present where its distance is stated.
   * - `grip`: the stick's bare end, a round precision grip.
   * - `tip`: the glowing end of the stick, facing `+Y`.
   * - `ashMount`: the top of the burner's ash, where a stick is planted up to
   *   the ash's depth.
   */
  export type Affordance =
    | "seat"
    | "top"
    | "kneeZone"
    | "palmZone"
    | "foreheadZone"
    | "grip"
    | "tip"
    | "ashMount";

  /** Measurements of the cushion. */
  export type MeditationCushionDimension = "diameter" | "height" | "mass";

  /**
   * Distances from the mat's near end to the middle of a place on it, and the size
   * those places share. They describe who uses the mat, not the mat, so all may
   * stay out.
   */
  export type PrayerMatZone =
    | "kneeDistance"
    | "palmDistance"
    | "foreheadDistance"
    | "zoneWidth"
    | "zoneDepth";

  /** Measurements of the mat. */
  export type PrayerMatDimension =
    | "width"
    | "length"
    | "thickness"
    | "mass"
    | PrayerMatZone;

  /** Measurements of the incense stick. */
  export type IncenseStickDimension =
    | "length"
    | "coreDiameter"
    | "coatedDiameter"
    | "bareLength"
    | "mass";

  /** Measurements of the burner. */
  export type IncenseBurnerDimension =
    | "diameter"
    | "height"
    | "wallThickness"
    | "floorThickness"
    | "ashDepth"
    | "footHeight"
    | "footDiameter"
    | "mass";

  /**
   * Every measurement of the ritual props, and what the compiler measures on a
   * cushion: its flat face's diameter, `faceDiameter`, and the side of the
   * square seat inside it, `seatSide`.
   */
  export type Dimension =
    | "tassels"
    | "faceDiameter"
    | "seatSide"
    | MeditationCushionDimension
    | PrayerMatDimension
    | IncenseStickDimension
    | IncenseBurnerDimension;

  /** What of the props has a colour of its own. */
  export type Colored = keyof typeof RITUAL_PROPS_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = RITUAL_PROPS_COLORS;

  /** One ring of a round body. */
  export interface IRing {
    /** Its place, of the height that its text names. */
    at: number;

    /** Its radius, of the widest. */
    radius: number;
  }

  /** How a cushion is sewn. Places are of its height; the upper half mirrors the lower. */
  export interface ICushionBuild {
    /** The panel from its flat face out to the piping. */
    panel: readonly IRing[];

    /** The piping round the panel. */
    piping: readonly IRing[];

    /** The side from the lower piping to the upper one. */
    side: readonly IRing[];
  }

  /** What is woven into a mat. */
  export interface IMatBuild {
    /** Where the border runs, in from every edge, of the mat's width. */
    border: IBorder;

    /** The arch's outline from the mat's middle, counterclockwise. */
    arch: readonly IWoven[];

    /** The row of tassels on each end. */
    tassels: ITassels;
  }

  /** A border's outer and inner edge. */
  export interface IBorder {
    from: number;
    to: number;
  }

  /** A corner of the woven arch. */
  export interface IWoven {
    /** Toward `+X`, of the mat's width. */
    across: number;

    /** Toward the far end, of the mat's length. */
    along: number;
  }

  /** The tassels of one end. */
  export interface ITassels {
    /** How many hang there. */
    count: number;

    /** The width of each, of the step from one to the next. */
    width: number;

    /** Their length, of the mat's. */
    length: number;

    /** The woven edge they hang from, of their length. */
    root: number;

    /** Their thickness and that of their woven edge, of the mat's. */
    thickness: number;
  }

  /** How a burner is cast. */
  export interface IBurnerBuild {
    /** Its wall round the ash, of the ash's depth. The first ring is the floor's. */
    body: readonly IRing[];

    /** Its wall above the ash, of the way from there to the rim. */
    mouth: readonly IRing[];

    /** Diameter of the circle its feet stand on, of the burner's. */
    feet: number;

    /** Density of the loose ash, of the bronze's. */
    ash: number;
  }

  /** The build of each kind that has one. */
  export interface IBuilds {
    /** A meditation cushion. */
    meditationCushion: ICushionBuild;

    /** A prayer mat. */
    prayerMat: IMatBuild;

    /** An incense burner. */
    incenseBurner: IBurnerBuild;
  }

  /** The builds of props whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = RITUAL_PROPS_BUILDS;

  /** Source location, optional scene ID and cushion measurements. */
  export interface IMeditationCushionParams extends Record<
    MeditationCushionDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "meditationCushion";

    /**
     * How deep an indenter sank into the cushion at each load. Without it the
     * cushion is rigid.
     */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** What the cushion is made to, over {@link BUILDS}. */
    build?: Partial<ICushionBuild>;

    /** Scene object ID, defaulting to `meditationCushion`. */
    id?: string;
  }

  /** Source location, optional scene ID and mat measurements. */
  export interface IPrayerMatParams
    extends
      Record<Exclude<PrayerMatDimension, PrayerMatZone>, number>,
      Partial<Record<PrayerMatZone, number>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "prayerMat";

    /** What the mat is made to, over {@link BUILDS}. */
    build?: Partial<IMatBuild>;

    /** Scene object ID, defaulting to `prayerMat`. */
    id?: string;
  }

  /** Source location, optional scene ID and stick measurements. */
  export interface IIncenseStickParams extends Record<
    IncenseStickDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "incenseStick";

    /** Scene object ID, defaulting to `incenseStick`. */
    id?: string;
  }

  /** Source location, optional scene ID and burner measurements. */
  export interface IIncenseBurnerParams extends Record<
    IncenseBurnerDimension,
    number
  > {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Which prop. */
    kind: "incenseBurner";

    /** What the burner is made to, over {@link BUILDS}. */
    build?: Partial<IBurnerBuild>;

    /** Scene object ID, defaulting to `incenseBurner`. */
    id?: string;
  }

  /** Parameters of any ritual prop. */
  export type IParams = (
    | IMeditationCushionParams
    | IPrayerMatParams
    | IIncenseStickParams
    | IIncenseBurnerParams
  ) &
    AutoMovieArchetypeDetail.IOptions;

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    RITUAL_PROPS_UNITS;

  /** No kind has a sourced range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = RITUAL_PROPS_BANDS;

  /**
   * One layout for each prop. Its sizes are estimates that an author can state
   * over. Pass it, or your own values, to {@link create}.
   */
  export const REFERENCE: Readonly<{
    meditationCushion: Readonly<Record<MeditationCushionDimension, number>>;
    prayerMat: Readonly<Record<PrayerMatDimension, number>>;
    incenseStick: Readonly<Record<IncenseStickDimension, number>>;
    incenseBurner: Readonly<Record<IncenseBurnerDimension, number>>;
  }> = RITUAL_PROPS_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      meditationCushion: true,
      prayerMat: true,
      incenseStick: true,
      incenseBurner: true,
    }),
  } as const;

  /** A size of a part in metres, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, making, colors and mass of a cushion. */
  export interface IMeditationCushionPartParams
    extends Readonly<Partial<Record<Exclude<MeditationCushionDimension, "mass">, PartMeasure>>> {
    /** Measured indentation of the cushion. Omit for a rigid surface. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** Selects the cushion, also when absent. */
    readonly kind?: "meditationCushion";

    /** How it is sewn, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<ICushionBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the cushion of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, weave, colors and mass of a mat, and how far from its near end the places on it lie. */
  export interface IPrayerMatPartParams
    extends Readonly<Partial<Record<Exclude<PrayerMatDimension, "mass">, PartMeasure>>> {
    /** Selects the mat. */
    readonly kind: "prayerMat";

    /** What is woven into it, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IMatBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the mat of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, colors and mass of a stick. */
  export interface IIncenseStickPartParams
    extends Readonly<Partial<Record<Exclude<IncenseStickDimension, "mass">, PartMeasure>>> {
    /** Selects the stick. */
    readonly kind: "incenseStick";

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the stick of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, casting, colors and mass of a burner. */
  export interface IIncenseBurnerPartParams
    extends Readonly<Partial<Record<Exclude<IncenseBurnerDimension, "mass">, PartMeasure>>> {
    /** Selects the burner. */
    readonly kind: "incenseBurner";

    /** How it is cast, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IBurnerBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Mass, kilograms. Absent, the burner of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What any of the props is made of as a part. */
  export type IPartParams =
    | IMeditationCushionPartParams
    | IPrayerMatPartParams
    | IIncenseStickPartParams
    | IIncenseBurnerPartParams;

  /**
   * Declare a prop of contemplative practice on the origin.
   *
   * - `meditationCushion` has its `seat` on top, whose front edge faces `+Z`.
   * - `prayerMat` lies along `+Z` with its whole `top`, and on it `kneeZone`, `palmZone` and
   *   `foreheadZone` from its near end on.
   * - `incenseStick` stands along `+Y` with its `grip` at the bare end and its glowing `tip`.
   * - `incenseBurner` stands on three feet. A stick is planted at its `ashMount` as deep as the ash.
   *
   * @param params The kind and what differs from {@link REFERENCE} and {@link BUILDS}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "meditationCushion":
        return declareMeditationCushionPart(
          params,
          REFERENCE.meditationCushion,
          BUILDS.meditationCushion,
        );
      case "prayerMat":
        return declarePrayerMatPart(params, REFERENCE.prayerMat, BUILDS.prayerMat);
      case "incenseStick":
        return declareIncenseStickPart(params, REFERENCE.incenseStick);
      case "incenseBurner":
        return declareIncenseBurnerPart(params, REFERENCE.incenseBurner, BUILDS.incenseBurner);
    }
  }
}
