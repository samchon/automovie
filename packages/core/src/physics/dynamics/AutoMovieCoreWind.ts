import type {
  IAutoMovieResult,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import { admitKernelResult } from "../../internal/validation-shared/admitKernelResult";
import { prepareBranchSway } from "../../internal/wind/prepareBranchSway";
import { prepareLeafSway } from "../../internal/wind/prepareLeafSway";
import { prepareWindField } from "../../internal/wind/prepareWindField";
import { readWindElementForce } from "../../internal/wind/readWindElementForce";
import type { IAutoMovieCoreKernelError } from "../../motion/evaluation/IAutoMovieCoreKernelError";

/** Ambient air velocity and the aerodynamic load on a surface element. */
export namespace AutoMovieCoreWind {
  /** A wind prepared once. */
  export interface IField {
    /** The air's velocity at a world point and film second, metres per second. */
    at: (point: IAutoMovieVector3, t: number) => IAutoMovieVector3;

    /** Upper bound on speed in m/s. It can be infinite for unbounded shear. */
    peak: number;
  }

  /** A surface element in the wind. */
  export interface IElement {
    /**
     * Its area, square metres, not negative.
     *
     * @minimum 0
     */
    area: number;

    /** Its unit normal, world. */
    normal: IAutoMovieVector3;

    /** Its velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** The air's velocity there, metres per second. */
    air: IAutoMovieVector3;

    /**
     * The drag coefficient, not negative.
     *
     * @minimum 0
     */
    drag: number;

    /**
     * The lift coefficient, not negative.
     *
     * @minimum 0
     */
    lift: number;

    /** Use both faces, or only the face whose normal points into the flow. */
    twoSided: boolean;

    /** Kilograms per cubic metre; `AutoMovieCoreAir.DENSITY` when absent. */
    density?: number;
  }

  /** A tapered branch or stalk. */
  export interface IBranch extends IBeam {
    /** Its base, world metres. */
    base: IAutoMovieVector3;

    /** Its direction at rest, unit, world. */
    direction: IAutoMovieVector3;
  }

  /** A tapered beam wherever it stands: a branch, a stalk or a leaf on its stem. */
  export interface IBeam {
    /**
     * Its length, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /**
     * The radius at its base, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /**
     * The radius at its tip, metres, positive.
     *
     * @exclusiveMinimum 0
     */
    tip: number;

    /**
     * Young's modulus, pascals, positive.
     *
     * @exclusiveMinimum 0
     */
    stiffness: number;

    /**
     * Kilograms per cubic metre, positive.
     *
     * @exclusiveMinimum 0
     */
    density: number;

    /**
     * The leaf area it carries, square metres, not negative.
     *
     * @minimum 0
     */
    leaves: number;

    /**
     * The damping ratio, above 0 and under 1.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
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

  /** A branch's bend by film second. */
  export interface ISway {
    /** Read the bend at one film second. */
    (t: number): IBend;

    /**
     * Upper bound on the tip's turn at every second, degrees: the turn when all
     * gusts push at once, or under `IField.peak` in a custom field.
     */
    readonly peak: number;
  }

  /**
   * How every leaf of one kind turns in one wind, as numbers a shader reads at
   * each leaf.
   *
   * A leaf whose rest midpoint `m` lies `d` from its base, `d` unit, turns
   * rigidly about its base by `atan(slope * p)` toward the wind across it,
   * about `d × across`, where
   *
   * - `across = s(m.y) * (mean - d (d · mean))`, `s(y) = (max(0, y) /
   *   shear.height)^shear.exponent` or 1 without shear;
   * - `p = |across|² * (1 + Σ gain_i cos(phase_i + wavenumber_i (direction · m) -
   *   rate_i t))`.
   *
   * That is the tip's turn `sway` gives the same beam at that place.
   */
  export interface ILeaves {
    /** The mean velocity at the shear's height, or anywhere without shear, m/s. */
    mean: IAutoMovieVector3;

    /** The unit direction the mean blows, or zero in still air. */
    direction: IAutoMovieVector3;

    /** The shear, or `null` for a uniform mean. */
    shear: IAutoMovieWind.IShear | null;

    /** The tangent of the tip's turn per square metre per square second. */
    slope: number;

    /** The gusts, as the leaves answer them; none in steady or still air. */
    harmonics: readonly IGust[];

    /**
     * The greatest turn, degrees, of a leaf whose midpoint is no higher than
     * `top`, world metres; `top` is read only under shear.
     */
    peak(top: number): number;
  }

  /** One gust harmonic as a leaf answers it. */
  export interface IGust {
    /** Factor on the mean load. */
    gain: number;

    /** Radians per metre along the wind. */
    wavenumber: number;

    /** Radians per second by which the phase falls. */
    rate: number;

    /** Phase at the origin at second 0, radians. */
    phase: number;
  }

  /** Why a wind or branch is refused. */
  export type RefusalKind = "gusts" | "branch";

  /**
   * Prepare steady wind, optionally with the stated power-law shear.
   *
   * A positive shear exponent gives zero speed at and below world height zero;
   * zero gives uniform flow, as MuJoCo's `option.wind`. Invalid inputs refuse
   * here. Longitudinal gusts follow the Kaimal spectrum (TurbSim v2, eq. 23)
   * in sixteen logarithmic bands from L/64 to 64L, normalized to the declared
   * intensity and carried downstream by the mean flow.
   *
   * @see NREL/TP-5000-60429, Wind Resource Assessment, eq. 4-2.
   */
  export function prepare(
    wind: IAutoMovieWind,
  ): IAutoMovieResult<IField, IAutoMovieCoreKernelError<RefusalKind>, null> {
    return admitKernelResult(prepareWindField(wind));
  }

  /**
   * Read the aerodynamic force on a surface element in world newtons.
   *
   * Lift is zero within ten degrees of the facing normal. Drag and lift both
   * use dynamic pressure, after Bullet's `btSoftBody::addAeroForceToFace`
   * (d3afe76132fc, zlib).
   */
  export function force(element: IElement): IAutoMovieVector3 {
    return readWindElementForce(element);
  }

  /**
   * Prepare how a branch, a stalk or a blade of grass sways in a wind.
   *
   * Pose a drawn branch by `angle` along its length. For a tail or hair use
   * `AutoMovieCoreMotionSecondary`. The wind's seed is the only seed.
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
  ): IAutoMovieResult<ISway, IAutoMovieCoreKernelError<RefusalKind>, null> {
    return admitKernelResult(prepareBranchSway(branch, field));
  }

  /**
   * Prepare how the leaves of one kind turn on their stems in a wind.
   *
   * Each leaf is one beam that turns rigidly about its base by the tip's turn
   * that `sway` gives the same beam at its place: its blade's area in `leaves`,
   * its stem's measures in the rest. A drawn leaf turns with no other state, so
   * any second is drawn alone.
   *
   * @param beam The stem and its blade.
   * @param wind The wind, the same that bends the limbs.
   * @returns The numbers of {@link ILeaves}, or a refusal: `gusts` for the wind
   *   and `branch` for the beam, as `prepare` and `sway` give them.
   */
  export function leaves(
    beam: IBeam,
    wind: IAutoMovieWind,
  ): IAutoMovieResult<ILeaves, IAutoMovieCoreKernelError<RefusalKind>, null> {
    return admitKernelResult(prepareLeafSway(beam, wind));
  }
}
