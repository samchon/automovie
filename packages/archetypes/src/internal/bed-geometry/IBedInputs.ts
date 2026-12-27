import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";

/**
 * What every bed is declared from: its id and any of its dimensions, in that
 * dimension's unit. One out of its band is reported, and each that is left out is
 * drawn from the seed. A specimen has no bands and states every dimension.
 */
export interface IBedInputs
  extends
    Partial<Record<IBedInputs.Dimension, number>>,
    AutoMovieArchetypeDetail.IOptions {
  readonly location?: IAutoMovieCompilerLocation;

  /** The model's id, unique in a scene; `bed` when absent. */
  id?: string;

  /**
   * Whether the sizes are the published ones or a specimen's of the author's
   * own; published when absent.
   */
  sizes?: "published" | "specimen";

  /**
   * Loose-mattress catalogue size. A seed draws an omitted one; without a seed it
   * is required. A specimen states its width and length instead.
   */
  size?: IBedInputs.Mattress;

  /** How the mattress gives under a weight; rigid when absent. */
  squeeze?: IAutoMovieModelYieldSqueeze;
}
export namespace IBedInputs {
  /**
   * What draws and names its own sizes: the platform beds `single` and `double`, a
   * loose `mattress`, a `hospital` bed, a `gurney`, a `crib` and a `bunk` bed.
   */
  export type Kind =
    | "single"
    | "double"
    | "mattress"
    | "hospital"
    | "gurney"
    | "crib"
    | "bunk";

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
   * The dimensions of every bed, metres except `mass` in kilograms.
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

  /** UK single or double catalogue size for a loose mattress. */
  export type Mattress = "single" | "double";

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
}
