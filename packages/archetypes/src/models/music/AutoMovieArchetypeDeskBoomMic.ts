import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { BOOM_MIC_UNITS } from "../../internal/desk-boom-mic/BOOM_MIC_UNITS";
import { createDeskBoomMicArchetype } from "../../internal/desk-boom-mic/createDeskBoomMicArchetype";

/** Declares a desk-clamped scissor boom microphone with a pop filter. */
export namespace AutoMovieArchetypeDeskBoomMic {
  /**
   * Declare a boom arm clamped to a desk, its microphone facing `+Z`. The
   * origin lies on the desk top under the clamp.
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
   * - `armGrip`: the lower arm.
   * - `micClip`: the shock mount's centre.
   * - `popFilterFace`: the filter's face toward the speaker.
   * - `baseYaw`, `lowerPitch`, `upperPitch`, `headTilt`: the arm's hinges.
   */
  export type Affordance =
    | "deskClamp"
    | "armGrip"
    | "micClip"
    | "popFilterFace"
    | "baseYaw"
    | "lowerPitch"
    | "upperPitch"
    | "headTilt";

  /** Sizes in metres and the mass in kilograms. */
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
    | "micDiameter"
    | "micLength"
    | "popDiameter"
    | "popThickness"
    | "popGap"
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

  /** One authored arm in metres and kilograms; not measured. */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    clampWidth: 0.05,
    clampDepth: 0.07,
    jawThickness: 0.012,
    tableThickness: 0.03,
    postHeight: 0.08,
    armDiameter: 0.018,
    lowerRise: 0.3,
    lowerReach: 0.15,
    upperDrop: 0.08,
    upperReach: 0.28,
    micDiameter: 0.05,
    micLength: 0.16,
    popDiameter: 0.14,
    popThickness: 0.006,
    popGap: 0.05,
    mass: 1.6,
  };
}
