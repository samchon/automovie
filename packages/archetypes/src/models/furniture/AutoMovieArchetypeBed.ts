import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { BED_BANDS } from "../../internal/bed-geometry/BED_BANDS";
import { BED_BUILD } from "../../internal/bed-geometry/BED_BUILD";
import { BED_COLORS } from "../../internal/bed-geometry/BED_COLORS";
import { BED_UNITS } from "../../internal/bed-geometry/BED_UNITS";
import { createBedArchetype } from "../../internal/bed-geometry/createBedArchetype";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";
import { AutoMovieArchetypeGurney } from "./AutoMovieArchetypeGurney";
import { AutoMovieArchetypeHospitalBed } from "./AutoMovieArchetypeHospitalBed";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";

/** Creates platform, hospital, crib and bunk beds, stretchers and loose mattresses. */
export namespace AutoMovieArchetypeBed {
  /**
   * Replay a stored platform bed, loose mattress, care bed, crib or bunk.
   *
   * @param params Saved kind, scene ID and applicable fixed dimensions. Only a
   *   loose mattress accepts `size`. The ID defaults to `bed`.
   * @param seed Numeric seed for free dimensions and the loose mattress size.
   *   Without a seed, a dimension or size left free is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeBed.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBed.Affordance,
    AutoMovieArchetypeBed.Dimension
  > {
    return createBedArchetype(params, seed);
  }

  /** Resolves each saved bed kind to the named factory that builds it. */
  export interface IProducers {
    /** Platform bed factory accepting the `single` settings. */
    single: (
      params: AutoMovieArchetypePlatformBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePlatformBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Platform bed factory accepting the `double` settings. */
    double: (
      params: AutoMovieArchetypePlatformBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePlatformBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Floor mattress factory with an optional catalogue size. */
    mattress: (
      params: AutoMovieArchetypeMattress.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeMattress.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Hospital bed factory with a patient surface and side bars. */
    hospital: (
      params: AutoMovieArchetypeHospitalBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeHospitalBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Caster stretcher factory with a patient surface and side seats. */
    gurney: (
      params: AutoMovieArchetypeGurney.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeGurney.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Crib factory with an enclosed mattress and side grasp bars. */
    crib: (
      params: AutoMovieArchetypeCrib.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCrib.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;

    /** Bunk bed factory with two mattress levels and a guard bar. */
    bunk: (
      params: AutoMovieArchetypeBunkBed.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBunkBed.Affordance,
      AutoMovieArchetypeBed.Dimension
    >;
  }

  /**
   * Named factory functions by saved kind. Call the selected factory with its
   * own options.
   */
  export const PRODUCERS: Readonly<IProducers> = {
    get single(): IProducers["single"] {
      return AutoMovieArchetypePlatformBed.create;
    },
    get double(): IProducers["double"] {
      return AutoMovieArchetypePlatformBed.create;
    },
    get mattress(): IProducers["mattress"] {
      return AutoMovieArchetypeMattress.create;
    },
    get hospital(): IProducers["hospital"] {
      return AutoMovieArchetypeHospitalBed.create;
    },
    get gurney(): IProducers["gurney"] {
      return AutoMovieArchetypeGurney.create;
    },
    get crib(): IProducers["crib"] {
      return AutoMovieArchetypeCrib.create;
    },
    get bunk(): IProducers["bunk"] {
      return AutoMovieArchetypeBunkBed.create;
    },
  };

  /**
   * The kinds of bed, each built by its own producer:
   *
   * - `single`, `double`: a platform bed 0.90 or 1.35 m wide,
   *   `AutoMovieArchetypePlatformBed`.
   * - `mattress`: a mattress laid on the floor, `AutoMovieArchetypeMattress`.
   * - `hospital`: a wheeled hospital bed with siderails,
   *   `AutoMovieArchetypeHospitalBed`.
   * - `gurney`: a stretcher on casters, `AutoMovieArchetypeGurney`.
   * - `crib`: a full-size crib with top rails, `AutoMovieArchetypeCrib`.
   * - `bunk`: a bunk bed with a guardrail, `AutoMovieArchetypeBunkBed`.
   */
  export type Kind =
    | "single"
    | "double"
    | "mattress"
    | "hospital"
    | "gurney"
    | "crib"
    | "bunk";

  /** Saved kind values accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    single: true,
    double: true,
    mattress: true,
    hospital: true,
    gurney: true,
    crib: true,
    bunk: true,
  });

  /**
   * The contacts available across saved bed kinds.
   *
   * `top` is the mattress top, with the head at local `-Z`. In a bunk it is
   * the lower mattress. `leftSide` and `rightSide` frame its long edges on `+X`
   * and `-X`. A crib has no side seats. Hospital beds and cribs expose
   * `leftRailGrip` and `rightRailGrip` at their side bars. A bunk adds the `upperTop`
   * mattress surface and the continuous `-X` `guardGrip`. A bunk and a platform bed
   * with a `footHeight` add `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`
   * and `rearRightGrip`, hook grips near the corners of the lower frame or the
   * side boards, `+Y` down, left `+X`, front `+Z`. A crib has the same four
   * under its flat lower side rails. The other kinds state in their own types
   * why they have none. A bunk adds its `ladderGrip` and each `rung0`, `rung1` and so
   * on, and a care bed its joints, {@link CareJoint}, {@link CareRail} and the
   * hospital bed's `backrestTurn`.
   */
  export type Affordance =
    | CareJoint
    | CareRail
    | "backrestTurn"
    | "ladderGrip"
    | `rung${number}`
    | "frontLeftGrip"
    | "frontRightGrip"
    | "rearLeftGrip"
    | "rearRightGrip"
    | "top"
    | "leftSide"
    | "rightSide"
    | "upperTop"
    | "guardGrip";

  /**
   * The joints under a care bed: the `lift` of the litter, positive up, the
   * middle stage of its columns, which follows by half, and each caster's
   * `Swivel` about the upright and `Roll` about its axle. Casters 1 and 3 stand
   * on `+X`, 1 and 2 at the foot.
   */
  export type CareJoint =
    | "lift"
    | "liftStage"
    | `caster${1 | 2 | 3 | 4}${"Swivel" | "Roll"}`;

  /** A siderail's hold and its drop, positive down. */
  export type CareRail = `${"left" | "right"}Rail${"Grip" | "Drop"}`;

  /**
   * The saved bed dimensions use metres, except `mass` in kilograms.
   *
   * `width` and `length` describe the mattress. `thickness` is mattress depth
   * in Y. Platform `height` is the mattress top, any height above the floor, and
   * a seed draws one of an ordinary bed. Crib `height` is the top of
   * the frame and bunk `height` is its overall height. `overallLength` and
   * `overallWidth` describe applicable outer frames. `litter` is the support
   * height below a care bed's mattress. `rail` is measured from the mattress
   * top on a hospital bed and from the mattress support on a crib. `gap`
   * separates bunk mattress supports and `clearance` gives the lower mattress
   * support height. `footHeight` stands a platform bed on feet, its side boards
   * this far above the floor and at least its build's `handRoom`; absent, it
   * stands flat.
   */
  export type Dimension =
    | "width"
    | "length"
    | "height"
    | "thickness"
    | "overallLength"
    | "overallWidth"
    | "litter"
    | "rail"
    | "gap"
    | "clearance"
    | "footHeight"
    | "mass";

  /** Metres for bed geometry and kilograms for empty model mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BED_UNITS;

  /** UK single or double catalogue size for a loose mattress. */
  export type Mattress = "single" | "double";

  /**
   * Saved bed kind, optional loose-mattress catalogue size, where its sizes come
   * from, its build and the dimensions of that kind.
   */
  export type IParams = IMattressParams | IFramedBedParams;

  /** A loose mattress, with its catalogue size. */
  export interface IMattressParams extends ISharedParams {
    /** Selects the loose mattress. */
    kind: "mattress";

    /**
     * Loose-mattress catalogue size. A seed draws an omitted one; without a
     * seed it is required. A specimen states its width and length instead.
     */
    size?: Mattress;

    /** How the mattress gives under a weight; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** Colour of the ticking, as `#rrggbb`. */
    color?: string;
  }

  /** Any other bed, which has no loose-mattress catalogue size. */
  export type IFramedBedParams = {
    [K in keyof IBuild]: IFramedBedParamsOf<K>;
  }[keyof IBuild];

  /** One framed bed's settings, with the build of its own kind. */
  export interface IFramedBedParamsOf<
    K extends keyof IBuild,
  > extends ISharedParams {
    /** Selects the named construction and its applicable dimensions. */
    kind: K;

    /** Never present: only a loose mattress has a catalogue size. */
    size?: never;

    /** How its mattress gives under a weight; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** What this bed is made to, over {@link BUILD}. */
    build?: Partial<IBuild[K]>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<IColors[K]>>;
  }

  /** What a platform bed is made to, metres unless stated. */
  export interface IPlatformBuild {
    /** From the mattress's top to the headboard's. */
    headboardRise: number;

    /** The headboard along the bed. */
    headboardThickness: number;

    /** The radius of a foot. */
    footRadius: number;

    /** From the base's faces in to a foot's middle. */
    footInset: number;

    /** From the head and the foot end in to a grip's middle. */
    gripInset: number;

    /** The thickness of the boards that hang along a raised bed's sides. */
    sideBoard: number;

    /** How far those boards hang below the base. */
    sideBoardDrop: number;

    /** The least height of a raised base. */
    leastBase: number;

    /** The least a raised bed leaves under its side boards for a lifting hand. */
    handRoom: number;

    /** The base's density against the wood's. */
    baseDensity: number;

    /** The mattress's density against the wood's. */
    mattressDensity: number;
  }

  /** What a bunk bed is made to, metres unless stated. */
  export interface IBunkBuild {
    /** The side of a corner post. */
    post: number;

    /** The diameter of a guardrail. */
    bar: number;

    /** The depth of the frame under a mattress. */
    base: number;

    /** The thickest upper mattress that the guard must rise above. */
    guardMattress: number;

    /** The guard's top above that mattress. */
    guardRise: number;

    /** What the climbing side's guard leaves open to the foot's post. */
    guardGap: number;

    /** The diameter of the ladder's stile and rungs. */
    rung: number;

    /** The longest step from rung to rung. */
    rungSpacing: number;

    /** From the lower frame's side in to a lift grip. */
    gripSide: number;

    /** From the lower frame's end in to a lift grip. */
    gripEnd: number;

    /** A mattress's density against the wood's. */
    mattressDensity: number;
  }

  /** What a crib is made to, metres unless stated. */
  export interface ICribBuild {
    /** The diameter of a slat. */
    slat: number;

    /** The diameter of a top rail and the width of a lower one. */
    bar: number;

    /** The side of a corner post. */
    post: number;

    /** The thickness of the support and the lower rails. */
    deck: number;

    /** The widest clear gap between slats. */
    slatGap: number;

    /** From the end of a lower rail in to a lift grip's middle. */
    gripInset: number;

    /** The mattress's density against the frame's. */
    mattressDensity: number;
  }

  /** What stands under the litter of a care bed, metres unless stated. */
  export interface ICareBuild {
    /** The litter's lowest height, where the lift ends below. */
    lowest: number;

    /** The litter's highest height, where the lift ends above. */
    highest: number;

    /** A caster's diameter. */
    caster: number;

    /** A caster's width. */
    casterWidth: number;

    /** From a caster's top to the chassis. */
    casterRoom: number;

    /** Height of the plate a caster swivels under, a share of that room. */
    casterMount: number;

    /** From a caster's swivel to its axle, along the floor. */
    casterTrail: number;

    /** The radius of the arm that holds a caster on its inner side. */
    casterArm: number;

    /** The chassis's height. */
    chassis: number;

    /** The outer radius of a column's fixed stage. */
    column: number;

    /** From the bed's middle to a column, a share of the overall length. */
    columnPlace: number;

    /** From the floor to a column's foot. */
    columnFloor: number;

    /** The wall of a column's two outer stages. */
    columnWall: number;

    /** The play between two stages. */
    columnPlay: number;

    /** The depth of the frame the columns raise. */
    deck: number;

    /** The mattress's density against the frame's. */
    mattressDensity: number;
  }

  /** What a hospital bed is made to, metres unless stated. */
  export interface IHospitalBuild extends ICareBuild {
    /** From the bed's middle to a caster, a share of the patient surface's width. */
    casterSpread: number;

    /** The thickness of the panels under the mattress. */
    panel: number;

    /** The backrest's share of the patient surface's length. */
    backrest: number;

    /** Degrees the backrest turns up. */
    backrestTurn: number;
  }

  /** What a stretcher is made to, metres unless stated. */
  export interface IGurneyBuild extends ICareBuild {
    /** Siderails outside the patient surface, or `null` for none. */
    siderail: ISiderail | null;
  }

  /** A stretcher's siderail, metres. */
  export interface ISiderail {
    /** Its top above the mattress when raised. */
    rise: number;

    /** Its thickness. */
    thickness: number;
  }

  /** What each framed kind is made to, beside its measurements. */
  export interface IBuild {
    /** A platform bed for one. */
    single: IPlatformBuild;

    /** A platform bed for two. */
    double: IPlatformBuild;

    /** A hospital bed. */
    hospital: IHospitalBuild;

    /** A stretcher. */
    gurney: IGurneyBuild;

    /** A crib. */
    crib: ICribBuild;

    /** A bunk bed. */
    bunk: IBunkBuild;
  }

  /** The build a bed takes where the author states none. */
  export const BUILD: Readonly<IBuild> = BED_BUILD;

  /**
   * What of a framed bed has a color of its own:
   *
   * - `frame`: the base, the head, the posts, the slats and the rails.
   * - `mattress`: the mattress.
   */
  export type Colored = "frame" | "mattress";

  /** What of a hospital bed or a stretcher has one: its casters' tyres too. */
  export type CareColored = Colored | "tyre";

  /** The colors of each framed kind, as `#rrggbb`. */
  export interface IColors {
    /** A platform bed for one. */
    single: Readonly<Record<Colored, string>>;

    /** A platform bed for two. */
    double: Readonly<Record<Colored, string>>;

    /** A hospital bed. */
    hospital: Readonly<Record<CareColored, string>>;

    /** A stretcher. */
    gurney: Readonly<Record<CareColored, string>>;

    /** A crib. */
    crib: Readonly<Record<Colored, string>>;

    /** A bunk bed. */
    bunk: Readonly<Record<Colored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = BED_COLORS;

  /**
   * Published dimensions by kind. The loose-mattress catalogue owns its width
   * and length, and the author states every size that has no band here.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BED_BANDS;

  /**
   * The parameters every bed shares: its id and an override for any of its
   * dimensions, in that dimension's unit. An override out of its band is
   * reported, and each dimension left out is drawn from the seed. A specimen has
   * no bands and states every dimension of its kind.
   */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `bed` when absent. */
    id?: string;

    /**
     * Whether the sizes are the published ones or a specimen's of the author's
     * own; published when absent.
     */
    sizes?: "published" | "specimen";
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
