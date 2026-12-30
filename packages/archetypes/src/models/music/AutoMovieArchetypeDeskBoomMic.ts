import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { BOOM_MIC_BUILD } from "../../internal/desk-boom-mic/BOOM_MIC_BUILD";
import { BOOM_MIC_COLORS } from "../../internal/desk-boom-mic/BOOM_MIC_COLORS";
import { BOOM_MIC_DRAWINGS } from "../../internal/desk-boom-mic/BOOM_MIC_DRAWINGS";
import { BOOM_MIC_DRESS } from "../../internal/desk-boom-mic/BOOM_MIC_DRESS";
import { BOOM_MIC_UNITS } from "../../internal/desk-boom-mic/BOOM_MIC_UNITS";
import { createDeskBoomMicArchetype } from "../../internal/desk-boom-mic/createDeskBoomMicArchetype";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareDeskBoomMicPart } from "../../internal/stand-forms/declareDeskBoomMicPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a desk-clamped spring boom microphone with a pop filter. */
export namespace AutoMovieArchetypeDeskBoomMic {
  /**
   * Declare a boom arm clamped to a desk, its microphone facing `+Z`. The
   * origin lies on the desk's back edge under the clamp's upper jaw.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    const { detail, ...boom } = params;
    return dressModel(
      createDeskBoomMicArchetype(boom, seed),
      detail,
      BOOM_MIC_DRESS,
      () => BOOM_MIC_DRAWINGS,
    );
  }

  /**
   * A boom arm as a composable part, at the sizes of {@link REFERENCE} where the author states
   * no other.
   *
   * Its port `base` lies on the desk's back edge as the origin of {@link create} does, and its
   * places have the names of {@link Affordance}. The reference mass holds for the reference
   * sizes, and any other arm weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareDeskBoomMicPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from {@link REFERENCE} and {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<AuthoredDimension, "mass">, PartMeasure>>> {
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole arm, kilograms. */
    readonly kg?: number;
  }

  /**
   * - `deskClamp`: the underside of the clamp's upper jaw, on the desk top.
   * - `armGrip`: the whole free length of the lower arm below its springs.
   * - `micMount`: the shock mount's centre, facing along the microphone.
   * - `popFilterFace`: the filter's face toward the speaker.
   * - `baseYaw`, `lowerPitch`, `upperPitch`, `headTilt`: the arm's hinges, a
   *   nod positive down.
   * - `popRemoval`: the pop filter's way off the mount, along `+Z`.
   */
  export type Affordance =
    | "deskClamp"
    | "armGrip"
    | "micMount"
    | "popFilterFace"
    | "baseYaw"
    | "lowerPitch"
    | "upperPitch"
    | "headTilt"
    | "popRemoval";

  /** Sizes in metres, turns in degrees and the mass in kilograms. */
  export type AuthoredDimension =
    | "clampWidth"
    | "clampDepth"
    | "jawThickness"
    | "tableThickness"
    | "postHeight"
    | "armDiameter"
    | "lowerRise"
    | "lowerReach"
    | "upperDrop"
    | "upperReach"
    | "springDiameter"
    | "micDiameter"
    | "micLength"
    | "popDiameter"
    | "popThickness"
    | "popGap"
    | "popTravel"
    | "yawTravel"
    | "lowerTravel"
    | "upperTravel"
    | "headDown"
    | "headUp"
    | "mass";

  /** The stated sizes and the arm length between shoulder and elbow. */
  export type Dimension = AuthoredDimension | "lowerLength";

  /** Source location, optional scene ID and every stated dimension. */
  export interface IParams
    extends Record<AuthoredDimension, number>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What the arm is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How an arm is made. */
  export interface IBuild {
    /** Diameter of the post on the clamp, of the arm's. */
    post: number;

    /** Where the springs lie beside each arm. */
    springs: ISprings;

    /** The shock ring round the microphone. */
    ring: IRing;

    /** Diameter of the bar that holds the pop filter, of the arm's. */
    popArm: number;

    /** Bevel of the clamp's jaws, of their thickness. */
    jawBevel: number;
  }

  /** The springs of both arms. */
  export interface ISprings {
    lower: ISpring;
    upper: ISpring;
  }

  /** The two ends of a spring, in shares of its arm's length. */
  export interface ISpring {
    from: number;
    to: number;
  }

  /** The shock ring, in microphone diameters. */
  export interface IRing {
    /** Its radius to the middle of its tube. */
    radius: number;

    /** Radius of its tube. */
    tube: number;

    /** Radius of each elastic cord. */
    cord: number;
  }

  /** The build of an arm whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = BOOM_MIC_BUILD;

  /**
   * What of an arm has a color of its own:
   *
   * - `body`: the clamp and both arms.
   * - `post`: the post on the clamp.
   * - `spring`: the springs.
   * - `ring`: the shock ring.
   * - `cord`: the elastic cords in the ring.
   * - `microphone`: the microphone.
   * - `popFilter`: the pop filter.
   * - `popArm`: the bar that holds the pop filter.
   */
  export type Colored =
    | "body"
    | "post"
    | "spring"
    | "ring"
    | "cord"
    | "microphone"
    | "popFilter"
    | "popArm";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = BOOM_MIC_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOOM_MIC_UNITS;

  /** No dimension is sampled; the author states every value. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One arm; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<AuthoredDimension, number>> = {
    clampWidth: 0.05,
    clampDepth: 0.07,
    jawThickness: 0.012,
    tableThickness: 0.03,
    postHeight: 0.08,
    armDiameter: 0.022,
    lowerRise: 0.3,
    lowerReach: 0.15,
    upperDrop: 0.08,
    upperReach: 0.28,
    springDiameter: 0.01,
    micDiameter: 0.05,
    micLength: 0.16,
    popDiameter: 0.14,
    popThickness: 0.006,
    popGap: 0.05,
    popTravel: 0.1,
    yawTravel: 170,
    lowerTravel: 40,
    upperTravel: 40,
    headDown: 15,
    headUp: 40,
    mass: 1.6,
  };
}
