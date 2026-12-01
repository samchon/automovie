import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/**
 * The wind a scene shares, and what it does to surfaces and plants.
 *
 * Prepare one field and give it to everything it moves: a soft body's
 * `aerodynamics`, a secondary chain's `wind`, a projectile's `drag.wind` and a
 * falling plate. Skill changes nothing here.
 */
export namespace AutoMovieEngineWind {
  /** A wind prepared once. */
  export interface IField {
    /** The air's velocity at a world point and film second, metres per second. */
    at: (point: IAutoMovieVector3, seconds: number) => IAutoMovieVector3;

    /** The greatest speed it reaches anywhere, metres per second. */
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

    /** Whether both faces feel the air; false feels only the normal's side. */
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

    /** The turn at a share of the length, 0 base to 1 tip, degrees. */
    angle: (share: number) => number;

    /** The unit axis it turns about, world. */
    axis: IAutoMovieVector3;
  }

  /** Why a wind or branch is refused. */
  export type RefusalKind = "gusts" | "branch";

  /**
   * Prepares a wind from its mean, shear and gusts.
   *
   * The gusts drift with the mean wind. Their seed is the only thing that
   * changes between two fields of one wind.
   *
   * Follows Stam 1997, "Stochastic dynamics: simulating the effects of
   * turbulence on flexible structures", over `AutoMovieEngineSpectralField`.
   *
   * @param wind The wind.
   * @returns The field, or a refusal: `gusts` (axis `gusts.intensity`,
   *   `gusts.length` or `shear.height`) out of range: use one in `feasible`.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    wind: IAutoMovieWind,
  ): IAutoMovieEnginePrepared<IField> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineWind.prepare", [wind]);
  }

  /**
   * Reads the drag and lift of the air on one surface element.
   *
   * Use it in a solver that moves the surface. For cloth give the wind to the
   * soft body instead. No seed and no refusal.
   *
   * Follows bullet3 d3afe76, `src/BulletSoftBody/btSoftBody.cpp`,
   * `addAeroForceToFace`, zlib.
   *
   * @param element The element and the air.
   * @returns The force, newtons, world.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function force(element: IElement): IAutoMovieVector3 {
    return pendingKernel("AutoMovieEngineWind.force", [element]);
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function sway(
    branch: IBranch,
    field: IField,
  ):
    | IAutoMovieEnginePrepared<(seconds: number) => IBend>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineWind.sway", [branch, field]);
  }
}
