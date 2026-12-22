import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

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
   * - `armGrip`: the lower arm below its springs.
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
    | "gripLength"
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
    location: IAutoMovieCompilerLocation;
    id?: string;
  }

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
    gripLength: 0.1,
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
