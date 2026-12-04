import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { prepareBranchSway } from "../internal/wind/prepareBranchSway";
import { prepareWindField } from "../internal/wind/prepareWindField";
import { readWindElementForce } from "../internal/wind/readWindElementForce";

/** Ambient air velocity and the aerodynamic load on a surface element. */
export namespace AutoMovieEngineWind {
  /** A wind prepared once. */
  export interface IField {
    /** The air's velocity at a world point and film second, metres per second. */
    at: (point: IAutoMovieVector3, t: number) => IAutoMovieVector3;

    /** Upper bound on speed in m/s. It can be infinite for unbounded shear. */
    peak: number;
  }

  /** A surface element in the wind. */
  export interface IElement {
    /** Its area, square metres, not negative. */
    area: number;

    /** Its unit normal, world. */
    normal: IAutoMovieVector3;

    /** Its velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** The air's velocity there, metres per second. */
    air: IAutoMovieVector3;

    /** The drag coefficient, not negative. */
    drag: number;

    /** The lift coefficient, not negative. */
    lift: number;

    /** Use both faces, or only the face whose normal points into the flow. */
    twoSided: boolean;

    /** Kilograms per cubic metre; `AutoMovieEngineAir.DENSITY` when absent. */
    density?: number;
  }

  /** A tapered branch or stalk. */
  export interface IBranch {
    /** Its base, world metres. */
    base: IAutoMovieVector3;

    /** Its direction at rest, unit, world. */
    direction: IAutoMovieVector3;

    /** Its length, metres, positive. */
    length: number;

    /** The radius at its base, metres, positive. */
    radius: number;

    /** The radius at its tip, metres, positive. */
    tip: number;

    /** Young's modulus, pascals, positive. */
    stiffness: number;

    /** Kilograms per cubic metre, positive. */
    density: number;

    /** The leaf area it carries, square metres, not negative. */
    leaves: number;

    /** The damping ratio, above 0 and under 1. */
    damping: number;
  }

  /** A branch's bend at one second. */
  export interface IBend {
    /** The tip's displacement, world metres. */
    tip: IAutoMovieVector3;

    /** The turn at a ratio of the length, 0 base to 1 tip, degrees. */
    angle: (ratio: number) => number;

    /** The unit axis it turns about, world. */
    axis: IAutoMovieVector3;
  }

  /** Why a wind or branch is refused. */
  export type RefusalKind = "gusts" | "branch";

  /**
   * Prepare steady wind, optionally with the stated power-law shear.
   *
   * A positive shear exponent gives zero speed at and below world height zero.
   * A zero exponent gives uniform flow. Invalid field inputs refuse during
   * preparation. The uniform wind follows MuJoCo da8449a12f4c,
   * `model/flex/flag.xml`, `option.wind`.
   *
   * @see NREL/TP-5000-60429, Wind Resource Assessment, eq. 4-2.
   * Longitudinal gusts follow the Kaimal spectrum (TurbSim v2, eq. 23).
   * Sixteen logarithmic bands span wavelengths from L/64 to 64L. Their
   * variance is normalized to the declared intensity. The mean flow carries
   * the pattern downstream, and shear scales the velocity at the reader.
   */
  export function prepare(
    wind: IAutoMovieWind,
  ):
    | IAutoMovieMotionPreparationSuccess<IField>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareWindField(wind);
  }

  /**
   * Read the aerodynamic force on a surface element in world newtons.
   *
   * Lift is zero within ten degrees of the facing normal. Drag and lift both
   * use dynamic pressure. Adapted from Bullet d3afe76132fc,
   * `src/BulletSoftBody/btSoftBody.cpp`, `btSoftBody::addAeroForceToFace` (zlib).
   */
  export function force(element: IElement): IAutoMovieVector3 {
    return readWindElementForce(element);
  }

  /**
   * Prepares how a branch, a stalk or a blade of grass sways in a wind.
   *
   * Pose a drawn branch by `angle` along its length. For a tail or hair use
   * `AutoMovieEngineMotionSecondary`. The wind's seed is the only seed.
   *
   * A tapered cantilever uses the wind at its rest midpoint as a uniform
   * transverse load over the length. Gusts from `prepare` drive one damped
   * mode about the mean load. A custom field is read as a quasi-static load.
   *
   * Follows Habel, Kusternig and Wimmer 2009, "Physically guided animation of
   * trees", sections 4.1, 4.2 and 5.2.
   *
   * @param branch The branch.
   * @param field The wind.
   * @returns Its bend by film second, or a refusal: `branch` (axis
   *   `branch.length`, `.radius`, `.tip`, `.stiffness`, `.density`,
   *   `.leaves`, `.direction` or `.damping`) outside the model domain.
   */
  export function sway(
    branch: IBranch,
    field: IField,
  ):
    | IAutoMovieMotionPreparationSuccess<(t: number) => IBend>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return prepareBranchSway(branch, field);
  }
}
