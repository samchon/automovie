import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BOOM_MIC_BUILD } from "../../internal/desk-boom-mic/BOOM_MIC_BUILD";
import { BOOM_MIC_UNITS } from "../../internal/desk-boom-mic/BOOM_MIC_UNITS";
import { createDeskBoomMicArchetype } from "../../internal/desk-boom-mic/createDeskBoomMicArchetype";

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
    return createDeskBoomMicArchetype(params, seed);
  }

  /**
   * - `deskClamp`: the underside of the clamp's upper jaw, on the desk top.
   * - `armGrip`: the whole free length of the lower arm below its springs.
   * - `micClip`: the shock mount's centre, facing along the microphone.
   * - `popFilterFace`: the filter's face toward the speaker.
   * - `baseYaw`, `lowerPitch`, `upperPitch`, `headTilt`: the arm's hinges, a
   *   nod positive down.
   * - `popRemoval`: the pop filter's way off the mount, along `+Z`.
   */
  export type Affordance =
    | "deskClamp"
    | "armGrip"
    | "micClip"
    | "popFilterFace"
    | "baseYaw"
    | "lowerPitch"
    | "upperPitch"
    | "headTilt"
    | "popRemoval";

  /** Sizes in metres, turns in degrees and the mass in kilograms. */
  export type Dimension =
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

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What the arm is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;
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

    /** Color of the clamp and of both arms, as `#rrggbb`. */
    bodyColor: string;

    /** Color of the post on the clamp. */
    postColor: string;

    /** Color of the springs. */
    springColor: string;

    /** Color of the shock ring. */
    ringColor: string;

    /** Color of the elastic cords in the ring. */
    cordColor: string;

    /** Color of the microphone. */
    microphoneColor: string;

    /** Color of the pop filter. */
    popFilterColor: string;

    /** Color of the bar that holds the pop filter. */
    popArmColor: string;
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

  /** The build of an arm whose author states none; all of it is authored. */
  export const BUILD: Readonly<IBuild> = BOOM_MIC_BUILD;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOOM_MIC_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Partial<Record<Dimension, IAutoMovieModelBand>>
  > = {};

  /** One authored arm; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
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
