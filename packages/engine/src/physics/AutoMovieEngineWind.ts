import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieVector3,
  IAutoMovieWind,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { AutoMovieEngineAir } from "./AutoMovieEngineAir";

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
   * @todo Positive gusts at nonzero mean speed need a specified spatial
   *   spectrum and discretization. Stam 1997, §5, works at fixed branches.
   */
  export function prepare(
    wind: IAutoMovieWind,
  ):
    | IAutoMovieMotionPreparationSuccess<IField>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const mean: IAutoMovieVector3 = { ...wind.mean };
    const speed: number = Math.hypot(mean.x, mean.y, mean.z);
    if (!Number.isFinite(speed))
      return refuse(
        "mean",
        speed,
        "Give a finite mean velocity in metres per second.",
      );
    const shear: IAutoMovieWind.IShear | undefined = wind.shear;
    if (shear !== undefined) {
      if (!Number.isFinite(shear.height) || shear.height <= 0)
        return refuse(
          "shear.height",
          shear.height,
          "Give a finite positive reference height in metres.",
        );
      if (!Number.isFinite(shear.exponent) || shear.exponent < 0)
        return refuse(
          "shear.exponent",
          shear.exponent,
          "Give a finite nonnegative shear exponent.",
        );
    }
    const gusts: IAutoMovieWind.IGusts | undefined = wind.gusts;
    if (gusts !== undefined) {
      if (!Number.isFinite(gusts.intensity) || gusts.intensity < 0)
        return refuse(
          "gusts.intensity",
          gusts.intensity,
          "Give a finite nonnegative standard deviation relative to the mean speed.",
        );
      if (!Number.isFinite(gusts.length) || gusts.length <= 0)
        return refuse(
          "gusts.length",
          gusts.length,
          "Give a finite positive gust length in metres.",
        );
      if (gusts.intensity > 0 && speed > 0)
        return pendingKernel("AutoMovieEngineWind.prepare (gusts)", [wind]);
    }
    if (speed === 0 || shear === undefined || shear.exponent === 0)
      return {
        success: true,
        value: { peak: speed, at: (): IAutoMovieVector3 => ({ ...mean }) },
      };
    const { height, exponent } = shear;
    return {
      success: true,
      value: {
        peak: Infinity,
        at: ({ y }): IAutoMovieVector3 => {
          const scale: number = (Math.max(0, y) / height) ** exponent;
          return {
            x: mean.x === 0 ? 0 : mean.x * scale,
            y: mean.y === 0 ? 0 : mean.y * scale,
            z: mean.z === 0 ? 0 : mean.z * scale,
          };
        },
      },
    };
  }

  /**
   * Read the aerodynamic force on a surface element in world newtons.
   *
   * Lift is zero within ten degrees of the facing normal. Drag and lift both
   * use dynamic pressure. Adapted from Bullet d3afe76132fc,
   * `src/BulletSoftBody/btSoftBody.cpp`, `btSoftBody::addAeroForceToFace` (zlib).
   */
  export function force(element: IElement): IAutoMovieVector3 {
    const vx: number = element.velocity.x - element.air.x;
    const vy: number = element.velocity.y - element.air.y;
    const vz: number = element.velocity.z - element.air.z;
    const speed: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
    const facing: number =
      speed === 0
        ? 0
        : (element.normal.x * vx +
            element.normal.y * vy +
            element.normal.z * vz) /
          speed;
    if (facing === 0 || (facing < 0 && element.twoSided === false))
      return { x: 0, y: 0, z: 0 };
    // Two-sided, the normal turns to face the flow, so n·v̂ = |facing|.
    const sense: number = facing < 0 ? -1 : 1;
    const along: number = Math.abs(facing);
    const pressure: number =
      0.5 *
      (element.density ?? AutoMovieEngineAir.DENSITY) *
      speed *
      element.area;
    const drag: number = -element.drag * pressure * along;
    // (n × v̂) × v̂ = (n·v̂) v̂ − n, of length sin, scaled by sin.
    const lift: number =
      along < COS_TEN_DEGREES
        ? element.lift * pressure * Math.sqrt(1 - along * along)
        : 0;
    return {
      x: drag * vx + lift * (along * vx - sense * element.normal.x * speed),
      y: drag * vy + lift * (along * vy - sense * element.normal.y * speed),
      z: drag * vz + lift * (along * vz - sense * element.normal.z * speed),
    };
  }

  /**
   * Prepares how a branch, a stalk or a blade of grass sways in a wind.
   *
   * Pose a drawn branch by `angle` along its length. For a tail or hair use
   * `AutoMovieEngineMotionSecondary`. The wind's seed is the only seed.
   *
   * Follows Habel, Kusternig and Wimmer 2009, "Physically guided animation of
   * trees", Comput. Graph. Forum 28:523.
   *
   * @param branch The branch.
   * @param field The wind.
   * @returns Its bend by film second, or a refusal: `branch` (axis
   *   `branch.length`, `.radius`, `.stiffness`, `.density` or `.damping`) out
   *   of range: use one in `feasible`.
   * @todo A velocity reader alone cannot supply the harmonic inputs for
   *   Habel et al. §5.2. A sourced wind-to-branch response contract is pending.
   */
  export function sway(
    branch: IBranch,
    field: IField,
  ):
    | IAutoMovieMotionPreparationSuccess<(t: number) => IBend>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineWind.sway", [branch, field]);
  }

  function refuse(
    axis: string,
    value: number,
    fix: string,
  ): IAutoMovieEngineRefusal<"gusts"> {
    return { success: false, type: "gusts", axis, value, feasible: null, fix };
  }
}

const COS_TEN_DEGREES: number = Math.cos(Math.PI / 18);
